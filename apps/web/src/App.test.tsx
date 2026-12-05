import {describe,expect,it} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {App} from "./App";
describe("RightsHub landing experience",()=>{
 it("communicates the rights platform direction without overstating capabilities",()=>{
  const html=renderToStaticMarkup(<App/>);
  expect(html).toContain("Know what you own");
  expect(html).toContain("Rights ownership");
  expect(html).toContain("License governance");
  expect(html).toContain("PLANNED");
 });
});
