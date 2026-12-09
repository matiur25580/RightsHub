import mongoose,{Schema} from "mongoose";
const userSchema=new Schema({email:{type:String,required:true,unique:true,lowercase:true,trim:true,maxlength:254},name:{type:String,required:true,trim:true,maxlength:120},passwordHash:{type:String,required:true,select:false},passwordSalt:{type:String,required:true,select:false},status:{type:String,enum:["active","disabled"],default:"active",index:true}},{timestamps:true});
const organizationSchema=new Schema({name:{type:String,required:true,trim:true,maxlength:120},slug:{type:String,required:true,lowercase:true,trim:true,unique:true},createdBy:{type:Schema.Types.ObjectId,ref:"User",required:true}},{timestamps:true});
const membershipSchema=new Schema({organizationId:{type:Schema.Types.ObjectId,ref:"Organization",required:true,index:true},userId:{type:Schema.Types.ObjectId,ref:"User",required:true,index:true},role:{type:String,enum:["owner","admin","rights_manager","licensing_manager","finance","viewer"],required:true},status:{type:String,enum:["active","suspended"],default:"active"}},{timestamps:true});
membershipSchema.index({organizationId:1,userId:1},{unique:true});
const sessionSchema=new Schema({userId:{type:Schema.Types.ObjectId,ref:"User",required:true,index:true},refreshTokenHash:{type:String,required:true,unique:true,select:false},expiresAt:{type:Date,required:true,index:{expires:0}},revokedAt:{type:Date,default:null},userAgent:{type:String,maxlength:500},ipAddress:{type:String,maxlength:80}},{timestamps:true});
export const User = ((mongoose.models.User as mongoose.Model<any>|undefined) ?? mongoose.model<any>("User",userSchema)) as unknown as mongoose.Model<any>;
export const Organization = ((mongoose.models.Organization as mongoose.Model<any>|undefined) ?? mongoose.model<any>("Organization",organizationSchema)) as unknown as mongoose.Model<any>;
export const Membership = ((mongoose.models.Membership as mongoose.Model<any>|undefined) ?? mongoose.model<any>("Membership",membershipSchema)) as unknown as mongoose.Model<any>;

const rightsHolderSchema=new Schema({organizationId:{type:Schema.Types.ObjectId,ref:"Organization",required:true,index:true},name:{type:String,required:true,trim:true,maxlength:180},holderType:{type:String,enum:["individual","company","publisher","creator","estate","other"],required:true},email:{type:String,lowercase:true,trim:true,maxlength:254},website:{type:String,trim:true,maxlength:500},externalReference:{type:String,trim:true,maxlength:120},status:{type:String,enum:["active","inactive"],default:"active",index:true},createdBy:{type:Schema.Types.ObjectId,ref:"User",required:true}},{timestamps:true});
rightsHolderSchema.index({organizationId:1,externalReference:1},{unique:true,sparse:true});
rightsHolderSchema.index({organizationId:1,name:1});
const contentAssetSchema=new Schema({organizationId:{type:Schema.Types.ObjectId,ref:"Organization",required:true,index:true},assetCode:{type:String,required:true,trim:true,uppercase:true,maxlength:64},title:{type:String,required:true,trim:true,maxlength:200},description:{type:String,trim:true,maxlength:4000},contentType:{type:String,enum:["video","audio","image","text","design","software","other"],required:true,index:true},status:{type:String,enum:["draft","active","archived"],default:"draft",index:true},ownershipRevision:{type:Number,default:0},createdBy:{type:Schema.Types.ObjectId,ref:"User",required:true},updatedBy:{type:Schema.Types.ObjectId,ref:"User",required:true}},{timestamps:true});
contentAssetSchema.index({organizationId:1,assetCode:1},{unique:true});
contentAssetSchema.index({organizationId:1,status:1,contentType:1});
const ownershipSchema=new Schema({organizationId:{type:Schema.Types.ObjectId,ref:"Organization",required:true,index:true},assetId:{type:Schema.Types.ObjectId,ref:"ContentAsset",required:true,index:true},rightsHolderId:{type:Schema.Types.ObjectId,ref:"RightsHolder",required:true},share:{type:Number,required:true,min:0.01,max:100},rightType:{type:String,enum:["copyright","master","publishing","performance","distribution","other"],required:true},territory:{type:String,trim:true,maxlength:120,default:"Worldwide"},effectiveFrom:{type:Date,required:true},effectiveTo:{type:Date,default:null},createdBy:{type:Schema.Types.ObjectId,ref:"User",required:true}},{timestamps:true});
ownershipSchema.index({organizationId:1,assetId:1,rightsHolderId:1,rightType:1},{unique:true});
const evidenceSchema=new Schema({organizationId:{type:Schema.Types.ObjectId,ref:"Organization",required:true,index:true},assetId:{type:Schema.Types.ObjectId,ref:"ContentAsset",required:true,index:true},label:{type:String,required:true,trim:true,maxlength:180},evidenceType:{type:String,enum:["contract_reference","registration","assignment","release","correspondence","other"],required:true},storageReference:{type:String,required:true,maxlength:2048},notes:{type:String,trim:true,maxlength:2000},addedBy:{type:Schema.Types.ObjectId,ref:"User",required:true}},{timestamps:true});
export const RightsHolder = ((mongoose.models.RightsHolder as mongoose.Model<any>|undefined) ?? mongoose.model<any>("RightsHolder",rightsHolderSchema)) as unknown as mongoose.Model<any>;
export const ContentAsset = ((mongoose.models.ContentAsset as mongoose.Model<any>|undefined) ?? mongoose.model<any>("ContentAsset",contentAssetSchema)) as unknown as mongoose.Model<any>;
export const AssetOwnership = ((mongoose.models.AssetOwnership as mongoose.Model<any>|undefined) ?? mongoose.model<any>("AssetOwnership",ownershipSchema)) as unknown as mongoose.Model<any>;
export const AssetEvidence = ((mongoose.models.AssetEvidence as mongoose.Model<any>|undefined) ?? mongoose.model<any>("AssetEvidence",evidenceSchema)) as unknown as mongoose.Model<any>;

const licenseSchema=new Schema({organizationId:{type:Schema.Types.ObjectId,ref:"Organization",required:true,index:true},agreementCode:{type:String,required:true,trim:true,uppercase:true,maxlength:64},title:{type:String,required:true,trim:true,maxlength:200},assetId:{type:Schema.Types.ObjectId,ref:"ContentAsset",required:true,index:true},rightsHolderId:{type:Schema.Types.ObjectId,ref:"RightsHolder",required:true,index:true},rightType:{type:String,enum:["copyright","master","publishing","performance","distribution","other"],required:true},permittedUses:{type:[String],required:true,validate:(v:string[])=>v.length>0&&v.length<=30},territories:{type:[String],required:true,validate:(v:string[])=>v.length>0&&v.length<=100},restrictions:{type:[String],default:[]},exclusive:{type:Boolean,default:false},startsAt:{type:Date,required:true},endsAt:{type:Date,required:true},renewalNoticeDays:{type:Number,min:0,max:730,default:90},status:{type:String,enum:["draft","pending_approval","approved","rejected","active","expired","terminated"],default:"draft",index:true},createdBy:{type:Schema.Types.ObjectId,ref:"User",required:true},updatedBy:{type:Schema.Types.ObjectId,ref:"User",required:true}},{timestamps:true});
licenseSchema.index({organizationId:1,agreementCode:1},{unique:true});
licenseSchema.index({organizationId:1,status:1,endsAt:1});
const licenseApprovalSchema=new Schema({organizationId:{type:Schema.Types.ObjectId,ref:"Organization",required:true,index:true},licenseId:{type:Schema.Types.ObjectId,ref:"LicenseAgreement",required:true,index:true},action:{type:String,enum:["submitted","approved","rejected","activated","terminated"],required:true},actorId:{type:Schema.Types.ObjectId,ref:"User",required:true},comment:{type:String,trim:true,maxlength:2000}},{timestamps:true});
licenseApprovalSchema.index({organizationId:1,licenseId:1,createdAt:-1});
export const LicenseAgreement = ((mongoose.models.LicenseAgreement as mongoose.Model<any>|undefined) ?? mongoose.model<any>("LicenseAgreement",licenseSchema)) as unknown as mongoose.Model<any>;
export const LicenseApproval = ((mongoose.models.LicenseApproval as mongoose.Model<any>|undefined) ?? mongoose.model<any>("LicenseApproval",licenseApprovalSchema)) as unknown as mongoose.Model<any>;
export const Session = ((mongoose.models.Session as mongoose.Model<any>|undefined) ?? mongoose.model<any>("Session",sessionSchema)) as unknown as mongoose.Model<any>;

const royaltyRuleSchema=new Schema({
 organizationId:{type:Schema.Types.ObjectId,ref:"Organization",required:true,index:true},
 licenseId:{type:Schema.Types.ObjectId,ref:"LicenseAgreement",required:true,index:true},
 calculation:{type:String,enum:["gross_percentage","net_percentage","per_unit"],required:true},
 rate:{type:Number,required:true,min:0,max:1000000},
 currency:{type:String,required:true,uppercase:true,match:/^[A-Z]{3}$/},
 createdBy:{type:Schema.Types.ObjectId,ref:"User",required:true}
},{timestamps:true});
royaltyRuleSchema.index({organizationId:1,licenseId:1},{unique:true});
const usageEventSchema=new Schema({
 organizationId:{type:Schema.Types.ObjectId,ref:"Organization",required:true,index:true},
 licenseId:{type:Schema.Types.ObjectId,ref:"LicenseAgreement",required:true,index:true},
 assetId:{type:Schema.Types.ObjectId,ref:"ContentAsset",required:true,index:true},
 rightsHolderId:{type:Schema.Types.ObjectId,ref:"RightsHolder",required:true,index:true},
 externalEventId:{type:String,required:true,trim:true,maxlength:120},
 eventDate:{type:Date,required:true,index:true},
 usageType:{type:String,required:true,trim:true,lowercase:true,maxlength:100},
 territory:{type:String,required:true,trim:true,maxlength:120},
 units:{type:Number,required:true,min:0.000001,max:1000000000},
 grossRevenue:{type:Number,required:true,min:0,max:1000000000000},
 netRevenue:{type:Number,required:true,min:0,max:1000000000000},
 currency:{type:String,required:true,uppercase:true,match:/^[A-Z]{3}$/},
 calculation:{type:String,enum:["gross_percentage","net_percentage","per_unit"],required:true},
 rate:{type:Number,required:true,min:0,max:1000000},
 ownershipShare:{type:Number,required:true,min:0.01,max:100},
 royaltyAmount:{type:Number,required:true,min:0},
 status:{type:String,enum:["accepted"],default:"accepted",index:true},
 ingestedBy:{type:Schema.Types.ObjectId,ref:"User",required:true}
},{timestamps:{createdAt:true,updatedAt:false}});
usageEventSchema.index({organizationId:1,externalEventId:1},{unique:true});
usageEventSchema.index({organizationId:1,licenseId:1,eventDate:-1});
usageEventSchema.index({organizationId:1,rightsHolderId:1,currency:1,eventDate:-1});
export const RoyaltyRule = ((mongoose.models.RoyaltyRule as mongoose.Model<any>|undefined) ?? mongoose.model<any>("RoyaltyRule",royaltyRuleSchema)) as unknown as mongoose.Model<any>;
export const UsageEvent = ((mongoose.models.UsageEvent as mongoose.Model<any>|undefined) ?? mongoose.model<any>("UsageEvent",usageEventSchema)) as unknown as mongoose.Model<any>;
