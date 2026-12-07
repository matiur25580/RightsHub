import {describe,expect,it} from "vitest";
import {findClearanceConflicts,type ClearanceAgreement} from "./clearance-conflicts.js";
const base:ClearanceAgreement={_id:"a1",agreementCode:"LIC-A",title:"Exclusive streaming grant",assetId:"asset-1",rightsHolderId:"holder-1",rightType:"master",permittedUses:["streaming"],territories:["India"],exclusive:true,startsAt:"2026-01-01T00:00:00.000Z",endsAt:"2026-12-31T23:59:59.000Z",status:"active"};
const other=(patch:Partial<ClearanceAgreement>={}):ClearanceAgreement=>({...base,_id:"a2",agreementCode:"LIC-B",title:"Second grant",rightsHolderId:"holder-2",...patch});
describe("rights clearance conflict detection",()=>{
 it("detects overlapping exclusive grants for the same asset, right, territory and use",()=>{
  const [conflict]=findClearanceConflicts([base,other({exclusive:true,startsAt:"2026-06-01T00:00:00.000Z",endsAt:"2027-03-01T00:00:00.000Z"})]);
  expect(conflict).toMatchObject({severity:"critical",rightType:"master",territories:["India"],permittedUses:["streaming"],agreementA:{code:"LIC-A"},agreementB:{code:"LIC-B"},overlapStartsAt:"2026-06-01T00:00:00.000Z"});
 });
 it("flags a non-exclusive grant overlapping an exclusive grant as a clearance risk",()=>{
  expect(findClearanceConflicts([base,other({exclusive:false})])[0]?.severity).toBe("high");
 });
 it("ignores non-exclusive pairs and non-overlapping terms",()=>{
  expect(findClearanceConflicts([{...base,exclusive:false},other({exclusive:false})])).toHaveLength(0);
  expect(findClearanceConflicts([base,other({startsAt:"2027-01-01T00:00:00.000Z"})])).toHaveLength(0);
  expect(findClearanceConflicts([base,other({startsAt:"2026-12-31T23:59:59.000Z",endsAt:"2027-02-01T00:00:00.000Z"})])).toHaveLength(0);
 });
 it("treats Worldwide and all-use scopes as wildcards without inferring region hierarchies",()=>{
  const [conflict]=findClearanceConflicts([base,other({territories:["Worldwide"],permittedUses:["all"]})]);
  expect(conflict).toMatchObject({territories:["India"],permittedUses:["streaming"]});
  expect(findClearanceConflicts([base,other({territories:["Europe"],permittedUses:["streaming"]})])).toHaveLength(0);
 });
 it("requires the same asset and right type and excludes inactive agreements",()=>{
  expect(findClearanceConflicts([base,other({assetId:"asset-2"})])).toHaveLength(0);
  expect(findClearanceConflicts([base,other({rightType:"copyright"})])).toHaveLength(0);
  expect(findClearanceConflicts([base,other({status:"terminated"})])).toHaveLength(0);
 });
});
