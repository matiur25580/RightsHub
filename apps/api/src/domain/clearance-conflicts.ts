export type ClearanceAgreement={
 _id:string;
 agreementCode:string;
 title:string;
 assetId:string;
 rightsHolderId:string;
 rightType:string;
 permittedUses:string[];
 territories:string[];
 exclusive:boolean;
 startsAt:Date|string;
 endsAt:Date|string;
 status:string;
};
function normalized(values:string[]){return values.map(value=>value.trim().toLowerCase()).filter(Boolean);}
function intersects(left:string[],right:string[],wildcards:string[],wildcardLabel:string){
 const a=normalized(left),b=normalized(right);
 const aWide=a.some(value=>wildcards.includes(value)),bWide=b.some(value=>wildcards.includes(value));
 if(aWide&&bWide)return [wildcardLabel];
 if(aWide)return [...new Set(right.map(value=>value.trim()).filter(Boolean))];
 if(bWide)return [...new Set(left.map(value=>value.trim()).filter(Boolean))];
 const rightSet=new Set(b);
 return [...new Set(left.filter(value=>rightSet.has(value.trim().toLowerCase())).map(value=>value.trim()))];
}
export function findClearanceConflicts(agreements:ClearanceAgreement[],maxResults=500){
 const eligible=agreements.filter(item=>["pending_approval","approved","active"].includes(item.status));
 const groups=new Map<string,ClearanceAgreement[]>();
 for(const item of eligible){
  const key=item.assetId+"|"+item.rightType;
  const group=groups.get(key)??[];
  group.push(item);groups.set(key,group);
 }
 const conflicts:any[]=[];
 for(const group of groups.values()){
  group.sort((a,b)=>new Date(a.startsAt).getTime()-new Date(b.startsAt).getTime()||a.agreementCode.localeCompare(b.agreementCode));
  for(let i=0;i<group.length;i++){
   const left=group[i];if(!left)continue;
   const leftStart=new Date(left.startsAt),leftEnd=new Date(left.endsAt);
   for(let j=i+1;j<group.length;j++){
    const right=group[j];if(!right)continue;
    const rightStart=new Date(right.startsAt),rightEnd=new Date(right.endsAt);
    if(rightStart>leftEnd)break;
    if(!left.exclusive&&!right.exclusive)continue;
    const overlapStart=new Date(Math.max(leftStart.getTime(),rightStart.getTime()));
    const overlapEnd=new Date(Math.min(leftEnd.getTime(),rightEnd.getTime()));
    if(overlapStart>=overlapEnd)continue;
    const territories=intersects(left.territories,right.territories,["worldwide","*"],"Worldwide");
    const permittedUses=intersects(left.permittedUses,right.permittedUses,["all","*"],"All permitted uses");
    if(!territories.length||!permittedUses.length)continue;
    conflicts.push({
     severity:left.exclusive&&right.exclusive?"critical":"high",
     assetId:left.assetId,
     rightType:left.rightType,
     agreementA:{id:left._id,code:left.agreementCode,title:left.title,rightsHolderId:left.rightsHolderId,status:left.status,exclusive:left.exclusive},
     agreementB:{id:right._id,code:right.agreementCode,title:right.title,rightsHolderId:right.rightsHolderId,status:right.status,exclusive:right.exclusive},
     overlapStartsAt:overlapStart.toISOString(),
     overlapEndsAt:overlapEnd.toISOString(),
     territories,
     permittedUses,
     reason:"Exclusive grants overlap for the same asset, right type, territory and permitted use."
    });
    if(conflicts.length>=maxResults)return conflicts.sort((a,b)=>a.overlapStartsAt.localeCompare(b.overlapStartsAt)||a.agreementA.code.localeCompare(b.agreementA.code));
   }
  }
 }
 return conflicts.sort((a,b)=>a.overlapStartsAt.localeCompare(b.overlapStartsAt)||a.agreementA.code.localeCompare(b.agreementA.code));
}
