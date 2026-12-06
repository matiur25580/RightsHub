import {describe,expect,it} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {App} from "./App";
describe("RightsHub license workspace",()=>{
 it("renders the secure identity entry point",()=>{
  const html=renderToStaticMarkup(<App />);
  expect(html).toContain("Create your rights workspace");
  expect(html).toContain("DIGITAL RIGHTS &amp; LICENSING INTELLIGENCE");
 });
});
