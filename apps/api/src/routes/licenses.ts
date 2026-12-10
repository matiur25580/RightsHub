import {Router} from "express";
import {z} from "zod";
import {AssetOwnership,ContentAsset,LicenseAgreement,LicenseApproval,RightsHolder} from "../models/index.js";
import {requireAuth,requireOrganizationRole} from "../middleware/auth.js";
import {findClearanceConflicts} from "../domain/clearance-conflicts.js";
export const licenseRouter=Router();
licenseRouter.use(requireAuth);
licenseRouter.use("/:organizationId",requireOrganizationRole());
const managers=["owner","admin","rights_manager","licensing_manager"] as const;
const agreementInput=z.object({agreementCode:z.string().trim().min(2).max(64).regex(/^[a-zA-Z0-9_-]+$/),title:z.string().trim().min(2).max(200),assetId:z.string().regex(/^[a-f0-9]{24}$/i),rightsHolderId:z.string().regex(/^[a-f0-9]{24}$/i),rightType:z.enum(["copyright","master","publishing","performance","distribution","other"]),permittedUses:z.array(z.string().trim().min(2).max(100)).min(1).max(30),territories:z.array(z.string().trim().min(2).max(100)).min(1).max(100),restrictions:z.array(z.string().trim().min(2).max(300)).max(50).default([]),exclusive:z.boolean().default(false),startsAt:z.coerce.date(),endsAt:z.coerce.date(),renewalNoticeDays:z.number().int().min(0).max(730).default(90)}).refine(v=>v.endsAt>v.startsAt,"Agreement end must be later than its start.");
const org=(req:import("express").Request)=>req.membership!.organizationId;
const fail=(res:import("express").Response,code:string,message:string,status=400)=>res.status(status).json({error:{code,message}});
const missing=(res:import("express").Response)=>fail(res,"NOT_FOUND","The requested agreement was not found.",404);
const canManage=(role:string)=>managers.includes(role as any);
licenseRouter.get("/:organizationId",async(req,res)=>{
 const page=Math.max(1,Number(req.query.page)||1),limit=Math.min(100,Math.max(1,Number(req.query.limit)||20));const filter:any={organizationId:org(req)};if(req.query.status)filter.status=String(req.query.status);
 if(req.query.q){const q=String(req.query.q).trim().slice(0,100).replace(/[^a-zA-Z0-9 _-]/g,"");if(q)filter.$or=[{title:{$regex:q,$options:"i"}},{agreementCode:{$regex:q,$options:"i"}}];}
 const [items,total]=await Promise.all([LicenseAgreement.find(filter).populate("assetId","title assetCode").populate("rightsHolderId","name holderType").sort({updatedAt:-1}).skip((page-1)*limit).limit(limit).lean(),LicenseAgreement.countDocuments(filter)]);res.json({items,total,page,limit});
});
licenseRouter.post("/:organizationId",async(req,res)=>{
 if(!canManage(req.membership!.role)){fail(res,"FORBIDDEN","Licensing manager access is required.",403);return;}const p=agreementInput.safeParse(req.body);if(!p.success){fail(res,"VALIDATION_ERROR","Provide valid agreement terms and a positive term window.");return;}
 const [asset,holder,ownership]=await Promise.all([ContentAsset.findOne({_id:p.data.assetId,organizationId:org(req),status:{$ne:"archived"}}),RightsHolder.findOne({_id:p.data.rightsHolderId,organizationId:org(req),status:"active"}),AssetOwnership.findOne({organizationId:org(req),assetId:p.data.assetId,rightsHolderId:p.data.rightsHolderId,rightType:p.data.rightType,effectiveTo:null})]);
 if(!asset){fail(res,"ASSET_NOT_FOUND","Active content asset not found in this organization.",404);return;}if(!holder){fail(res,"HOLDER_NOT_FOUND","Active rights holder not found in this organization.",404);return;}if(!ownership){fail(res,"OWNERSHIP_REQUIRED","An active ownership allocation for this holder, asset and right type is required.",409);return;}
 try{const item=await LicenseAgreement.create({...p.data,organizationId:org(req),status:"draft",createdBy:req.auth!.userId,updatedBy:req.auth!.userId});res.status(201).json({item});}catch(e:any){if(e?.code===11000){fail(res,"AGREEMENT_CODE_IN_USE","Agreement code already exists in this organization.",409);return;}throw e;}
});

const conflictWindow=z.object({from:z.coerce.date().optional(),to:z.coerce.date().optional()}).strict();
licenseRouter.get("/:organizationId/clearance-conflicts",async(req,res)=>{
 const parsed=conflictWindow.safeParse(req.query);
 if(!parsed.success){fail(res,"VALIDATION_ERROR","Provide valid clearance analysis dates.");return;}
 const from=parsed.data.from??new Date(),to=parsed.data.to??new Date(from.getTime()+180*86400000);
 if(from>=to||to.getTime()-from.getTime()>365*86400000){fail(res,"INVALID_ANALYSIS_WINDOW","Choose a date range up to 365 days.");return;}
 const records:any[]=await LicenseAgreement.find({organizationId:org(req),status:{$in:["pending_approval","approved","active"]},startsAt:{$lte:to},endsAt:{$gte:from}}).select("_id agreementCode title assetId rightsHolderId rightType permittedUses territories exclusive startsAt endsAt status").sort({startsAt:1,agreementCode:1}).limit(1001).lean();
 const truncated=records.length>1000,analyzed=records.slice(0,1000);
 const conflicts=findClearanceConflicts(analyzed.map(item=>({...item,_id:String(item._id),assetId:String(item.assetId),rightsHolderId:String(item.rightsHolderId)})),500);
 const conflictResultsTruncated=conflicts.length>=500,resultsTruncated=truncated||conflictResultsTruncated;
 res.json({period:{from:from.toISOString(),to:to.toISOString()},analyzedAgreements:analyzed.length,conflictCount:conflicts.length,conflictsReturned:conflicts.length,conflicts,truncated:resultsTruncated,completeness:resultsTruncated?"partial":"complete"});
});

licenseRouter.get("/:organizationId/:licenseId",async(req,res)=>{
 const item=await LicenseAgreement.findOne({_id:req.params.licenseId,organizationId:org(req)}).populate("assetId","title assetCode").populate("rightsHolderId","name holderType").lean();if(!item){missing(res);return;}
 const approvals=await LicenseApproval.find({licenseId:req.params.licenseId,organizationId:org(req)}).populate("actorId","name email").sort({createdAt:1}).lean();res.json({item,approvals});
});
licenseRouter.patch("/:organizationId/:licenseId",async(req,res)=>{
 if(!canManage(req.membership!.role)){fail(res,"FORBIDDEN","Licensing manager access is required.",403);return;}
 const p=z.object({title:z.string().trim().min(2).max(200).optional(),permittedUses:z.array(z.string().trim().min(2).max(100)).min(1).max(30).optional(),territories:z.array(z.string().trim().min(2).max(100)).min(1).max(100).optional(),restrictions:z.array(z.string().trim().min(2).max(300)).max(50).optional(),exclusive:z.boolean().optional(),startsAt:z.coerce.date().optional(),endsAt:z.coerce.date().optional(),renewalNoticeDays:z.number().int().min(0).max(730).optional()}).strict().safeParse(req.body);
 if(!p.success||!Object.keys(p.data??{}).length){fail(res,"VALIDATION_ERROR","Provide valid editable agreement terms.");return;}const item:any=await LicenseAgreement.findOne({_id:req.params.licenseId,organizationId:org(req)});if(!item){missing(res);return;}if(!["draft","rejected"].includes(item.status)){fail(res,"INVALID_LIFECYCLE","Only draft or rejected agreements can be edited.",409);return;}
 const starts=p.data.startsAt??item.startsAt,ends=p.data.endsAt??item.endsAt;if(ends<=starts){fail(res,"INVALID_TERM","Agreement end must be later than its start.");return;}Object.assign(item,p.data,{updatedBy:req.auth!.userId,status:"draft"});await item.save();res.json({item});
});
licenseRouter.post("/:organizationId/:licenseId/submit",async(req,res)=>{
 if(!canManage(req.membership!.role)){fail(res,"FORBIDDEN","Licensing manager access is required.",403);return;}const item=await LicenseAgreement.findOne({_id:req.params.licenseId,organizationId:org(req)});if(!item){missing(res);return;}if(!["draft","rejected"].includes(item.status)){fail(res,"INVALID_LIFECYCLE","Only draft or rejected agreements can be submitted.",409);return;}
 item.status="pending_approval";item.updatedBy=req.auth!.userId;await item.save();await LicenseApproval.create({organizationId:org(req),licenseId:item._id,action:"submitted",actorId:req.auth!.userId});res.json({item});
});
licenseRouter.patch("/:organizationId/:licenseId/decision",async(req,res)=>{
 if(!["owner","admin","licensing_manager"].includes(req.membership!.role)){fail(res,"FORBIDDEN","Only an owner, admin or licensing manager can decide an agreement.",403);return;}const p=z.object({decision:z.enum(["approved","rejected"]),comment:z.string().trim().max(2000).optional()}).safeParse(req.body);if(!p.success){fail(res,"VALIDATION_ERROR","Choose approved or rejected and an optional review comment.");return;}
 const item=await LicenseAgreement.findOne({_id:req.params.licenseId,organizationId:org(req)});if(!item){missing(res);return;}if(item.status!=="pending_approval"){fail(res,"INVALID_LIFECYCLE","Only pending agreements can be reviewed.",409);return;}if(String(item.createdBy)===req.auth!.userId){fail(res,"SELF_APPROVAL_BLOCKED","The agreement creator cannot approve or reject their own agreement.",403);return;}
 item.status=p.data.decision;item.updatedBy=req.auth!.userId;await item.save();await LicenseApproval.create({organizationId:org(req),licenseId:item._id,action:p.data.decision,actorId:req.auth!.userId,comment:p.data.comment});res.json({item});
});
licenseRouter.post("/:organizationId/:licenseId/activate",async(req,res)=>{
 if(!canManage(req.membership!.role)){fail(res,"FORBIDDEN","Licensing manager access is required.",403);return;}const item=await LicenseAgreement.findOne({_id:req.params.licenseId,organizationId:org(req)});if(!item){missing(res);return;}if(item.status!=="approved"){fail(res,"INVALID_LIFECYCLE","Only approved agreements can be activated.",409);return;}
 const now=new Date();if(item.startsAt>now||item.endsAt<=now){fail(res,"OUTSIDE_TERM","Agreement can only be activated within its effective term.",409);return;}item.status="active";item.updatedBy=req.auth!.userId;await item.save();await LicenseApproval.create({organizationId:org(req),licenseId:item._id,action:"activated",actorId:req.auth!.userId});res.json({item});
});
licenseRouter.post("/:organizationId/:licenseId/terminate",async(req,res)=>{
 if(!canManage(req.membership!.role)){fail(res,"FORBIDDEN","Licensing manager access is required.",403);return;}const p=z.object({comment:z.string().trim().min(5).max(2000)}).safeParse(req.body);if(!p.success){fail(res,"VALIDATION_ERROR","A termination reason is required.");return;}
 const item=await LicenseAgreement.findOne({_id:req.params.licenseId,organizationId:org(req)});if(!item){missing(res);return;}if(!["active","approved"].includes(item.status)){fail(res,"INVALID_LIFECYCLE","Only approved or active agreements can be terminated.",409);return;}item.status="terminated";item.updatedBy=req.auth!.userId;await item.save();await LicenseApproval.create({organizationId:org(req),licenseId:item._id,action:"terminated",actorId:req.auth!.userId,comment:p.data.comment});res.json({item});
});
