import {useCallback,useEffect,useState} from "react";
type Conflict={severity:"high"|"critical";rightType:string;agreementA:{id:string;code:string;title:string;status:string;exclusive:boolean};agreementB:{id:string;code:string;title:string;status:string;exclusive:boolean};overlapStartsAt:string;overlapEndsAt:string;territories:string[];permittedUses:string[];reason:string};
type Report={period:{from:string;to:string};analyzedAgreements:number;conflictCount:number;conflicts:Conflict[];truncated:boolean;completeness:"complete"|"partial"};
const API=import.meta.env.VITE_API_URL??"http://localhost:4000/api/v1";
const day=(value:Date)=>value.toISOString().slice(0,10);
export function ClearancePanel({token,organizationId}:{token:string;organizationId:string}){
 const [from,setFrom]=useState(day(new Date()));
 const [to,setTo]=useState(day(new Date(Date.now()+180*86400000)));
 const [report,setReport]=useState<Report|null>(null);
 const [message,setMessage]=useState("");
 const [busy,setBusy]=useState(false);
 const load=useCallback(async()=>{
  if(!token||!organizationId)return;
  setBusy(true);setMessage("");
  try{
   const query=new URLSearchParams({from:new Date(from+"T00:00:00.000Z").toISOString(),to:new Date(to+"T23:59:59.999Z").toISOString()});
   const response=await fetch(API+"/licenses/"+organizationId+"/clearance-conflicts?"+query.toString(),{credentials:"include",headers:{Authorization:"Bearer "+token}});
   const data=await response.json();
   if(!response.ok)throw new Error(data.error?.message??"Unable to analyze clearance conflicts.");
   setReport(data);
  }catch(error){setMessage(error instanceof Error?error.message:"Unable to analyze clearance conflicts.");}
  finally{setBusy(false);}
 },[token,organizationId,from,to]);
 useEffect(()=>{void load();},[load]);
 if(!organizationId)return null;
 return <section className="clearance-panel">
  <div className="registry-heading"><div><p className="eyebrow">RIGHTS INTELLIGENCE / CLEARANCE RISK</p><h2>Exclusive rights conflict scan</h2><p className="muted">Identify overlapping exclusive grants for the same asset, right type, territory and permitted use before clearance decisions.</p></div><span className="quality-pill">ON-DEMAND ANALYSIS</span></div>
  <div className="clearance-filters"><label>From<input type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label><label>To<input type="date" value={to} onChange={e=>setTo(e.target.value)}/></label><button onClick={()=>void load()} disabled={busy}>{busy?"Scanning…":"Run clearance scan"}</button></div>
  {message&&<p className="message" role="status">{message}</p>}
  {report&&<><div className="clearance-summary"><div><strong>{report.analyzedAgreements}</strong><small>Agreements analyzed</small></div><div><strong>{report.conflictCount}</strong><small>Potential conflicts</small></div><div><strong>{report.completeness==="complete"?"Complete":"Partial"}</strong><small>Analysis coverage</small></div></div>
   {report.truncated&&<p className="clearance-warning">The scan reached its 1,000-agreement or 500-conflict safety cap. Results are partial; narrow the date range for a more complete scan.</p>}
   <div className="clearance-list">{report.conflicts.map((item,i)=><article className="clearance-card" key={item.agreementA.id+"-"+item.agreementB.id}><div className="clearance-card-head"><strong>Potential exclusive-right conflict #{i+1}</strong><span className={"clearance-severity "+item.severity}>{item.severity}</span></div><div className="clearance-pair"><div><small>{item.agreementA.code} · {item.agreementA.status}</small><b>{item.agreementA.title}</b><span>{item.agreementA.exclusive?"Exclusive grant":"Non-exclusive grant"}</span></div><div><small>{item.agreementB.code} · {item.agreementB.status}</small><b>{item.agreementB.title}</b><span>{item.agreementB.exclusive?"Exclusive grant":"Non-exclusive grant"}</span></div></div><p>{item.rightType} · {item.territories.join(", ")} · {item.permittedUses.join(", ")}</p><small>Overlap: {new Date(item.overlapStartsAt).toLocaleDateString()} – {new Date(item.overlapEndsAt).toLocaleDateString()}</small><p className="muted">{item.reason}</p></article>)}{report.conflicts.length===0&&<p className="empty-state">No overlapping exclusive grants were detected in this analysis window. This is a rule-based screen, not a legal clearance opinion.</p>}</div></>}
  <p className="fine-print">Territories and permitted uses are compared by exact normalized labels; Worldwide and all-use markers act as wildcards. Regional hierarchies and legal equivalence are not inferred. The scan does not replace legal review or automatically block approvals.</p>
 </section>;
}
