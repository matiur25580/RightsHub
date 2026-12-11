import {Router} from "express";
import mongoose from "mongoose";
import {z} from "zod";
import {AssetEvidence,AssetOwnership,ContentAsset,RightsHolder} from "../models/index.js";
import {requireAuth,requireOrganizationRole} from "../middleware/auth.js";
import {exceedsOwnershipCapacity,isTransactionUnavailable} from "../domain/ownership-concurrency.js";
class OwnershipOperationError extends Error{constructor(public status:number,public code:string,message:string){super(message);}}
export const rightsRouter=Router();
rightsRouter.use(requireAuth);
rightsRouter.use("/:organizationId",requireOrganizationRole());
const manager=["owner","admin","rights_manager"] as const;
const holderInput=z.object({name:z.string().trim().min(2).max(180),holderType:z.enum(["individual","company","publisher","creator","estate","other"]),email:z.string().email().max(254).optional(),website:z.string().url().max(500).optional(),externalReference:z.string().trim().max(120).optional()});
const assetInput=z.object({assetCode:z.string().trim().min(2).max(64).regex(/^[a-zA-Z0-9_-]+$/),title:z.string().trim().min(2).max(200),description:z.string().trim().max(4000).optional(),contentType:z.enum(["video","audio","image","text","design","software","other"])});
const ownershipInput=z.object({rightsHolderId:z.string().regex(/^[a-f0-9]{24}$/i),share:z.number().positive().max(100),rightType:z.enum(["copyright","master","publishing","performance","distribution","other"]),territory:z.string().trim().max(120).default("Worldwide"),effectiveFrom:z.coerce.date(),effectiveTo:z.coerce.date().nullable().optional()});
const evidenceInput=z.object({label:z.string().trim().min(2).max(180),evidenceType:z.enum(["contract_reference","registration","assignment","release","correspondence","other"]),storageReference:z.string().url().max(2048).refine(v=>v.startsWith("https://"),"Evidence references must use HTTPS."),notes:z.string().trim().max(2000).optional()});
const org=(req:import("express").Request)=>req.membership!.organizationId;
const fail=(res:import("express").Response,code:string,message:string,status=400)=>res.status(status).json({error:{code,message}});
const missing=(res:import("express").Response)=>fail(res,"NOT_FOUND","The requested rights resource was not found.",404);
rightsRouter.get("/:organizationId/rights-holders",async(req,res)=>{
 const page=Math.max(1,Number(req.query.page)||1),limit=Math.min(100,Math.max(1,Number(req.query.limit)||20)),q=String(req.query.q??"").trim();
 const filter:any={organizationId:org(req),status:"active"};if(q)filter.name={$regex:q.replace(/[^a-zA-Z0-9 _-]/g,""),$options:"i"};
 const [items,total]=await Promise.all([RightsHolder.find(filter).sort({name:1}).skip((page-1)*limit).limit(limit).lean(),RightsHolder.countDocuments(filter)]);
 res.json({items,total,page,limit});
});
rightsRouter.post("/:organizationId/rights-holders",async(req,res)=>{
 if(!manager.includes(req.membership!.role as any)){fail(res,"FORBIDDEN","Rights manager access is required.",403);return;}
 const p=holderInput.safeParse(req.body);if(!p.success){fail(res,"VALIDATION_ERROR","Provide valid rights holder details.");return;}
 try{const item=await RightsHolder.create({...p.data,organizationId:org(req),createdBy:req.auth!.userId});res.status(201).json({item});}catch(e:any){if(e?.code===11000){fail(res,"DUPLICATE_HOLDER","This external rights-holder reference already exists.",409);return;}throw e;}
});
rightsRouter.get("/:organizationId/assets",async(req,res)=>{
 const page=Math.max(1,Number(req.query.page)||1),limit=Math.min(100,Math.max(1,Number(req.query.limit)||20));
 const filter:any={organizationId:org(req)};if(req.query.status)filter.status=String(req.query.status);if(req.query.contentType)filter.contentType=String(req.query.contentType);
 if(req.query.q){const q=String(req.query.q).trim().slice(0,100).replace(/[^a-zA-Z0-9 _-]/g,"");if(q)filter.$or=[{title:{$regex:q,$options:"i"}},{assetCode:{$regex:q,$options:"i"}}];}
 const [items,total]=await Promise.all([ContentAsset.find(filter).sort({updatedAt:-1}).skip((page-1)*limit).limit(limit).lean(),ContentAsset.countDocuments(filter)]);
 res.json({items,total,page,limit});
});
rightsRouter.post("/:organizationId/assets",async(req,res)=>{
 if(!manager.includes(req.membership!.role as any)){fail(res,"FORBIDDEN","Rights manager access is required.",403);return;}
 const p=assetInput.safeParse(req.body);if(!p.success){fail(res,"VALIDATION_ERROR","Provide a valid asset code, title and content type.");return;}
 try{const item=await ContentAsset.create({...p.data,organizationId:org(req),createdBy:req.auth!.userId,updatedBy:req.auth!.userId});res.status(201).json({item});}catch(e:any){if(e?.code===11000){fail(res,"ASSET_CODE_IN_USE","Asset code already exists in this organization.",409);return;}throw e;}
});
rightsRouter.get("/:organizationId/assets/:assetId",async(req,res)=>{
 const item:any=await ContentAsset.findOne({_id:req.params.assetId,organizationId:org(req)}).lean();if(!item){missing(res);return;}
 const [ownership,evidence]=await Promise.all([AssetOwnership.find({assetId:item._id,organizationId:org(req)}).populate("rightsHolderId","name holderType").lean(),AssetEvidence.find({assetId:item._id,organizationId:org(req)}).sort({createdAt:-1}).lean()]);
 res.json({item,ownership,evidence});
});
rightsRouter.patch("/:organizationId/assets/:assetId",async(req,res)=>{
 if(!manager.includes(req.membership!.role as any)){fail(res,"FORBIDDEN","Rights manager access is required.",403);return;}
 const p=z.object({title:z.string().trim().min(2).max(200).optional(),description:z.string().trim().max(4000).optional(),status:z.enum(["draft","active","archived"]).optional()}).strict().safeParse(req.body);
 if(!p.success||!Object.keys(p.data??{}).length){fail(res,"VALIDATION_ERROR","Provide valid asset fields.");return;}
 const item=await ContentAsset.findOneAndUpdate({_id:req.params.assetId,organizationId:org(req)},{$set:{...p.data,updatedBy:req.auth!.userId}},{new:true,runValidators:true});if(!item){missing(res);return;}res.json({item});
});
rightsRouter.post("/:organizationId/assets/:assetId/ownership",async(req,res)=>{
 if(!manager.includes(req.membership!.role as any)){fail(res,"FORBIDDEN","Rights manager access is required.",403);return;}
 const p=ownershipInput.safeParse(req.body);if(!p.success){fail(res,"VALIDATION_ERROR","Provide valid ownership details.");return;}
 if(p.data.effectiveTo&&p.data.effectiveTo<=p.data.effectiveFrom){fail(res,"INVALID_TERM","Ownership end must be later than its start.");return;}
 const session=await mongoose.startSession();let item:any;
 try{
  await session.withTransaction(async()=>{
   const asset=await ContentAsset.findOneAndUpdate({_id:req.params.assetId,organizationId:org(req)},{$inc:{ownershipRevision:1}},{new:true,session});
   if(!asset)throw new OwnershipOperationError(404,"NOT_FOUND","The requested rights resource was not found.");
   const holder=await RightsHolder.findOne({_id:p.data.rightsHolderId,organizationId:org(req),status:"active"}).session(session);
   if(!holder)throw new OwnershipOperationError(404,"HOLDER_NOT_FOUND","Active rights holder not found in this organization.");
   const existing=await AssetOwnership.find({assetId:asset._id,organizationId:org(req),rightType:p.data.rightType,effectiveTo:null}).session(session).lean();
   if(exceedsOwnershipCapacity(existing.map((entry:any)=>entry.share),p.data.share))throw new OwnershipOperationError(409,"OWNERSHIP_OVERALLOCATED","Active ownership shares for this right type cannot exceed 100%.");
   const created=await AssetOwnership.create([{...p.data,organizationId:org(req),assetId:asset._id,createdBy:req.auth!.userId}],{session});
   item=created[0];
  });
 }catch(error:any){
  if(error instanceof OwnershipOperationError){fail(res,error.code,error.message,error.status);return;}
  if(error?.code===11000){fail(res,"OWNERSHIP_ALREADY_EXISTS","This holder already has an ownership entry for this right type.",409);return;}
  if(isTransactionUnavailable(error)){fail(res,"OWNERSHIP_TRANSACTIONS_REQUIRED","Ownership allocation requires MongoDB transactions. Configure MongoDB as a replica set or sharded cluster, then retry.",503);return;}
  throw error;
 }finally{await session.endSession();}
 res.status(201).json({item});
});
rightsRouter.post("/:organizationId/assets/:assetId/evidence",async(req,res)=>{
 if(!manager.includes(req.membership!.role as any)){fail(res,"FORBIDDEN","Rights manager access is required.",403);return;}
 const p=evidenceInput.safeParse(req.body);if(!p.success){fail(res,"VALIDATION_ERROR","Provide valid evidence metadata and an HTTPS storage reference.");return;}
 const asset=await ContentAsset.findOne({_id:req.params.assetId,organizationId:org(req)});if(!asset){missing(res);return;}
 const item=await AssetEvidence.create({...p.data,organizationId:org(req),assetId:asset._id,addedBy:req.auth!.userId});res.status(201).json({item});
});
