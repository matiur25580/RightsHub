import {describe,expect,it} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {ClearancePanel} from "./ClearancePanel";
describe("RightsHub clearance risk panel",()=>{
 it("renders the on-demand conflict scan and legal review boundary",()=>{
  const html=renderToStaticMarkup(<ClearancePanel token="test-token" organizationId="507f1f77bcf86cd799439011"/>);
  expect(html).toContain("Exclusive rights conflict scan");
  expect(html).toContain("Run clearance scan");
  expect(html).toContain("does not replace legal review");
 });
 it("renders nothing without an active organization",()=>{
  expect(renderToStaticMarkup(<ClearancePanel token="test-token" organizationId=""/>)).toBe("");
 });
});
