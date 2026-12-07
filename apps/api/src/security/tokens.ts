import {createHmac,randomBytes,timingSafeEqual,createHash,scrypt as scryptCallback} from "node:crypto";
import {promisify} from "node:util";
import {env} from "../config/env.js";
const scrypt=promisify(scryptCallback);
export async function hashPassword(password:string):Promise<{salt:string;hash:string}>{const salt=randomBytes(16).toString("hex");const hash=await scrypt(password,salt,64) as Buffer;return {salt,hash:hash.toString("hex")};}
export async function verifyPassword(password:string,salt:string,expected:string):Promise<boolean>{const actual=await scrypt(password,salt,64) as Buffer;const wanted=Buffer.from(expected,"hex");return wanted.length===actual.length&&timingSafeEqual(actual,wanted);}
export function createAccessToken(userId:string,sessionId:string):string{
 const now=Math.floor(Date.now()/1000);const header=Buffer.from(JSON.stringify({alg:"HS256",typ:"JWT"})).toString("base64url");const payload=Buffer.from(JSON.stringify({sub:userId,sid:sessionId,iat:now,exp:now+env.ACCESS_TOKEN_TTL_SECONDS})).toString("base64url");const content=`${header}.${payload}`;return `${content}.${createHmac("sha256",env.JWT_SECRET).update(content).digest("base64url")}`;
}
export function verifyAccessToken(token:string):{userId:string;sessionId:string}|null{
 try{
  const parts=token.split(".");
  if(parts.length!==3)return null;
  const [header,payload,signature]=parts;
  if(!header||!payload||!signature||![header,payload,signature].every(part=>/^[A-Za-z0-9_-]+$/.test(part)))return null;
  const headerBytes=Buffer.from(header,"base64url"),payloadBytes=Buffer.from(payload,"base64url"),signatureBytes=Buffer.from(signature,"base64url");
  if(headerBytes.toString("base64url")!==header||payloadBytes.toString("base64url")!==payload||signatureBytes.toString("base64url")!==signature)return null;
  const h=JSON.parse(headerBytes.toString()) as {alg?:string;typ?:string};
  if(h.alg!=="HS256"||h.typ!=="JWT")return null;
  const content=header+"."+payload;
  const expected=createHmac("sha256",env.JWT_SECRET).update(content).digest();
  if(signatureBytes.length!==expected.length||!timingSafeEqual(signatureBytes,expected))return null;
  const claims=JSON.parse(payloadBytes.toString()) as {sub?:unknown;sid?:unknown;iat?:unknown;exp?:unknown};
  const now=Math.floor(Date.now()/1000);
  if(typeof claims.sub!=="string"||!claims.sub||typeof claims.sid!=="string"||!claims.sid)return null;
  if(typeof claims.iat!=="number"||!Number.isFinite(claims.iat)||claims.iat>now)return null;
  if(typeof claims.exp!=="number"||!Number.isFinite(claims.exp)||claims.exp<=now||claims.exp<=claims.iat)return null;
  return {userId:claims.sub,sessionId:claims.sid};
 }catch{return null;}
}
export const newRefreshToken=()=>randomBytes(48).toString("base64url");
export const digestToken=(token:string)=>createHash("sha256").update(token).digest("hex");
