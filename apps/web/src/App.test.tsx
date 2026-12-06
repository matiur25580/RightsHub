import {describe,expect,it} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {App} from "./App";
describe("RightsHub rights registry workspace",()=>{
 it("renders secure identity and rights registry entry points",()=>{
  const html=renderToStaticMarkup(<App />);
  expect(html).toContain("Create your rights workspace");
  expect(html).toContain("DIGITAL RIGHTS &amp; LICENSING INTELLIGENCE");
 });
});
