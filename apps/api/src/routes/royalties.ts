import {Router,type Request} from "express";
import mongoose from "mongoose";
import {z} from "zod";
import {AssetOwnership,LicenseAgreement,RightsHolder,RoyaltyRule,UsageEvent} from "../models/index.js";
import {requireAuth,requireOrganizationRole} from "../middleware/auth.js";
import {calculateRoyalty} from "../domain/royalty.js";

export const royaltyRouter=Router();
royaltyRouter.use("/:organizationId",requireAuth,requireOrganizationRole());
const objectId=z.string().regex(/^[a-f0-9]{24}$/i);
const ruleInput=z.object({
 licenseId:objectId,
 calculation:z.enum(["gross_percentage","net_percentage","per_unit"]),
 rate:z.number().finite().min(0).max(1000000),
 currency:z.string().regex(/^[A-Z]{3}$/)
}).refine(v=>v.calculation==="per_unit"||v.rate<=100,{message:"Percentage royalty rates cannot exceed 100%."});
const usageInput=z.object({
 licenseId:objectId,
 externalEventId:z.string().trim().min(1).max(120),
 eventDate:z.coerce.date(),
 usageType:z.string().trim().min(2).max(100),
 territory:z.string().trim().min(2).max(120),
 units:z.number().finite().positive().max(1000000000),
 grossRevenue:z.number().finite().min(0).max(1000000000000),
 netRevenue:z.number().finite().min(0).max(1000000000000),
 currency:z.string().regex(/^[A-Z]{3}$/)
}).refine(v=>v.netRevenue<=v.grossRevenue,{message:"Net revenue cannot exceed gross revenue."});
const org=(req:Request)=>req.membership!.organizationId;
const actor=(req:Request)=>req.auth!.userId;
const fail=(res:any,code:string,message:string,status=400)=>res.status(status).json({error:{code,message}});
const canConfigure=(role:string)=>["owner","admin","licensing_manager"].includes(role);
const canIngest=(role:string)=>["owner","admin","licensing_manager","finance"].includes(role);
const same=(a:string,b:string)=>a.trim().toLowerCase()===b.trim().toLowerCase();
const utcDay=(date:Date)=>new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth(),date.getUTCDate()));

royaltyRouter.get("/:organizationId/rules",async(req,res)=>{
 const rules=await RoyaltyRule.find({organizationId:org(req)}).populate("licenseId","agreementCode title status assetId rightsHolderId").sort({createdAt:-1}).lean();
 res.json({items:rules});
});

royaltyRouter.post("/:organizationId/rules",async(req,res)=>{
 if(!canConfigure(req.membership!.role)){fail(res,"FORBIDDEN","Only owners, admins or licensing managers can configure royalty rules.",403);return;}
 const parsed=ruleInput.safeParse(req.body);if(!parsed.success){fail(res,"VALIDATION_ERROR","Provide a valid royalty calculation, rate and ISO currency.");return;}
 const license=await LicenseAgreement.findOne({_id:parsed.data.licenseId,organizationId:org(req)});
 if(!license){fail(res,"LICENSE_NOT_FOUND","License agreement not found in this organization.",404);return;}
 if(!["approved","active"].includes(license.status)){fail(res,"LICENSE_NOT_ACTIVE","Royalty rules can only be attached to approved or active agreements.",409);return;}
 const existing=await RoyaltyRule.findOne({organizationId:org(req),licenseId:license._id});
 if(existing){
  const usageExists=await UsageEvent.exists({organizationId:org(req),licenseId:license._id});
  if(usageExists){fail(res,"RULE_LOCKED","A royalty rule cannot change after usage has been ingested; create a new agreement for revised terms.",409);return;}
  existing.calculation=parsed.data.calculation;existing.rate=parsed.data.rate;existing.currency=parsed.data.currency;await existing.save();res.json({rule:existing});return;
 }
 const rule=await RoyaltyRule.create({...parsed.data,organizationId:org(req),createdBy:actor(req)});
 res.status(201).json({rule});
});

royaltyRouter.post("/:organizationId/usage",async(req,res)=>{
 if(!canIngest(req.membership!.role)){fail(res,"FORBIDDEN","Finance or licensing manager access is required to ingest usage.",403);return;}
 const parsed=usageInput.safeParse(req.body);if(!parsed.success){fail(res,"VALIDATION_ERROR","Provide valid usage details, non-negative revenue and a three-letter currency code.");return;}
 const input=parsed.data;
 const license=await LicenseAgreement.findOne({_id:input.licenseId,organizationId:org(req),status:"active"});
 if(!license){fail(res,"LICENSE_NOT_ACTIVE","An active license agreement in this organization is required.",409);return;}
 const eventDay=utcDay(input.eventDate),today=utcDay(new Date()),licenseStartDay=utcDay(license.startsAt),licenseEndDay=utcDay(license.endsAt);
 if(eventDay>today){fail(res,"FUTURE_USAGE_DATE","Usage event date cannot be in the future.");return;}
 if(eventDay<licenseStartDay||eventDay>licenseEndDay){fail(res,"OUTSIDE_LICENSE_TERM","Usage date falls outside the license term.",409);return;}
 if(!license.permittedUses.some((v:string)=>same(v,input.usageType))){fail(res,"USE_NOT_PERMITTED","Usage type is not permitted by this agreement.",409);return;}
 if(!license.territories.some((v:string)=>same(v,"Worldwide")||same(v,input.territory))){fail(res,"TERRITORY_NOT_PERMITTED","Usage territory is not permitted by this agreement.",409);return;}
 const [rule,ownership]=await Promise.all([
  RoyaltyRule.findOne({organizationId:org(req),licenseId:license._id}),
  AssetOwnership.findOne({organizationId:org(req),assetId:license.assetId,rightsHolderId:license.rightsHolderId,rightType:license.rightType,effectiveFrom:{$lt:new Date(eventDay.getTime()+86400000)},$or:[{effectiveTo:null},{effectiveTo:{$gte:eventDay}}]})
 ]);
 if(!rule){fail(res,"ROYALTY_RULE_REQUIRED","Configure a royalty rule before ingesting usage.",409);return;}
 if(rule.currency!==input.currency){fail(res,"CURRENCY_MISMATCH","Usage currency must match the agreement royalty rule; FX conversion is not performed.",409);return;}
 if(!ownership){fail(res,"OWNERSHIP_ALLOCATION_MISSING","No effective ownership allocation exists for this rights holder and usage date.",409);return;}
 if(!same(ownership.territory,"Worldwide")&&!same(ownership.territory,input.territory)){fail(res,"OWNERSHIP_TERRITORY_MISMATCH","Ownership allocation does not cover this usage territory.",409);return;}
 const {basis,royaltyAmount}=calculateRoyalty({calculation:rule.calculation,rate:rule.rate,grossRevenue:input.grossRevenue,netRevenue:input.netRevenue,units:input.units,ownershipShare:ownership.share});
 try{
  const event=await UsageEvent.create({organizationId:org(req),licenseId:license._id,assetId:license.assetId,rightsHolderId:license.rightsHolderId,externalEventId:input.externalEventId,eventDate:input.eventDate,usageType:input.usageType,territory:input.territory,units:input.units,grossRevenue:input.grossRevenue,netRevenue:input.netRevenue,currency:input.currency,calculation:rule.calculation,rate:rule.rate,ownershipShare:ownership.share,royaltyAmount,ingestedBy:actor(req)});
  res.status(201).json({event,calculation:{basis,rate:rule.rate,calculation:rule.calculation,ownershipShare:ownership.share,royaltyAmount,currency:input.currency}});
 }catch(error:any){if(error?.code===11000){fail(res,"DUPLICATE_USAGE_EVENT","This external usage event ID has already been ingested in this organization.",409);return;}throw error;}
});

royaltyRouter.get("/:organizationId/usage",async(req,res)=>{
 const page=Math.max(1,Math.min(10000,Number(req.query.page)||1)),limit=Math.max(1,Math.min(100,Number(req.query.limit)||20));
 const filter:any={organizationId:org(req)};
 if(typeof req.query.licenseId==="string"){if(!objectId.safeParse(req.query.licenseId).success){fail(res,"VALIDATION_ERROR","Provide a valid license ID.");return;}filter.licenseId=req.query.licenseId;}
 if(typeof req.query.currency==="string")filter.currency=req.query.currency.toUpperCase();
 if(typeof req.query.from==="string"||typeof req.query.to==="string"){
  const from=req.query.from?new Date(String(req.query.from)):new Date("1970-01-01T00:00:00.000Z");
  const to=req.query.to?new Date(String(req.query.to)):new Date("9999-12-31T23:59:59.999Z");
  if(Number.isNaN(from.getTime())||Number.isNaN(to.getTime())||to<from){fail(res,"INVALID_DATE_RANGE","Provide a valid date range.");return;}
  filter.eventDate={$gte:from,$lte:to};
 }
 const [items,total]=await Promise.all([UsageEvent.find(filter).populate("licenseId","agreementCode title").populate("assetId","assetCode title").populate("rightsHolderId","name").sort({eventDate:-1,_id:-1}).skip((page-1)*limit).limit(limit).lean(),UsageEvent.countDocuments(filter)]);
 res.json({items,total,page,limit,pages:Math.ceil(total/limit)});
});

royaltyRouter.get("/:organizationId/reports",async(req,res)=>{
 const from=req.query.from?new Date(String(req.query.from)):new Date(Date.now()-90*86400000);
 const to=req.query.to?new Date(String(req.query.to)):new Date();
 if(Number.isNaN(from.getTime())||Number.isNaN(to.getTime())||to<from){fail(res,"INVALID_DATE_RANGE","Provide a valid report date range.");return;}
 const tenant=new mongoose.Types.ObjectId(org(req));
 const match={organizationId:tenant,eventDate:{$gte:from,$lte:to}};
 const [summary,holderGroups,licenseGroups,count]=await Promise.all([
  UsageEvent.aggregate([{$match:match},{$group:{_id:"$currency",events:{$sum:1},units:{$sum:"$units"},grossRevenue:{$sum:"$grossRevenue"},netRevenue:{$sum:"$netRevenue"},royaltyAmount:{$sum:"$royaltyAmount"}}},{$sort:{_id:1}}]),
  UsageEvent.aggregate([{$match:match},{$group:{_id:{holder:"$rightsHolderId",currency:"$currency"},events:{$sum:1},royaltyAmount:{$sum:"$royaltyAmount"}}}]),
  UsageEvent.aggregate([{$match:match},{$group:{_id:{license:"$licenseId",currency:"$currency"},events:{$sum:1},royaltyAmount:{$sum:"$royaltyAmount"}}}]),
  UsageEvent.countDocuments(match)
 ]);
 const [holders,licenses]=await Promise.all([
  RightsHolder.find({_id:{$in:holderGroups.map((x:any)=>x._id.holder)},organizationId:tenant}).select("name").lean(),
  LicenseAgreement.find({_id:{$in:licenseGroups.map((x:any)=>x._id.license)},organizationId:tenant}).select("agreementCode title").lean()
 ]);
 const holderNames=new Map(holders.map((x:any)=>[String(x._id),x.name]));
 const licenseInfo=new Map(licenses.map((x:any)=>[String(x._id),x]));
 const byHolder=holderGroups.map((x:any)=>({rightsHolderId:x._id.holder,name:holderNames.get(String(x._id.holder))??"Rights holder",currency:x._id.currency,events:x.events,royaltyAmount:x.royaltyAmount})).sort((a:any,b:any)=>String(a.name).localeCompare(String(b.name))||a.currency.localeCompare(b.currency));
 const byLicense=licenseGroups.map((x:any)=>({licenseId:x._id.license,...(licenseInfo.get(String(x._id.license))??{}),currency:x._id.currency,events:x.events,royaltyAmount:x.royaltyAmount})).sort((a:any,b:any)=>String(a.agreementCode).localeCompare(String(b.agreementCode))||a.currency.localeCompare(b.currency));
 res.json({generatedAt:new Date().toISOString(),period:{from:from.toISOString(),to:to.toISOString()},eventCount:count,byCurrency:summary,byRightsHolder:byHolder,byLicense:byLicense,methodology:"Deterministic agreement rule × reported usage basis × effective ownership share. No FX conversion, tax, deductions, reserves or settlement execution."});
});
