import {describe,expect,it} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {App} from "./App";
describe("RightsHub identity experience",()=>{
 it("renders account creation and organization access guidance",()=>{
  const html=renderToStaticMarkup(<App/>);
  expect(html).toContain("Create your rights workspace");
  expect(html).toContain("Organization-scoped roles");
  expect(html).toContain("Identity foundation");
 });
});
