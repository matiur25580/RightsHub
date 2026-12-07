import {describe,expect,it} from "vitest";
import request from "supertest";
import {app} from "./app.js";
describe("RightsHub API foundation",()=>{
 it("returns a database-independent health response",async()=>{
  const response=await request(app).get("/api/v1/health");
  expect(response.status).toBe(200);
  expect(response.body.status).toBe("ok");
  expect(response.body.service).toBe("rightshub-api");
  expect(response.body.timestamp).toBeTypeOf("string");
 });
 it("returns structured not-found errors",async()=>{
  const response=await request(app).get("/api/v1/missing");
  expect(response.status).toBe(404);
  expect(response.body.error.code).toBe("NOT_FOUND");
 });
});

describe("Rights registry access boundary",()=>{
 it("requires authentication before listing organization assets",async()=>{
  const response=await request(app).get("/api/v1/rights/507f1f77bcf86cd799439011/assets");
  expect(response.status).toBe(401);
  expect(response.body.error.code).toBe("UNAUTHENTICATED");
 });
 it("requires authentication before listing rights holders",async()=>{
  const response=await request(app).get("/api/v1/rights/507f1f77bcf86cd799439011/rights-holders");
  expect(response.status).toBe(401);
  expect(response.body.error.code).toBe("UNAUTHENTICATED");
 });
});

describe("Royalty intelligence access boundary",()=>{\n it("requires authentication before listing royalty rules",async()=>{\n  const response=await request(app).get("/api/v1/royalties/507f1f77bcf86cd799439011/rules");\n  expect(response.status).toBe(401);\n  expect(response.body.error.code).toBe("UNAUTHENTICATED");\n });\n it("requires authentication before ingesting usage events",async()=>{\n  const response=await request(app).post("/api/v1/royalties/507f1f77bcf86cd799439011/usage").send({});\n  expect(response.status).toBe(401);\n  expect(response.body.error.code).toBe("UNAUTHENTICATED");\n });\n});\n\ndescribe("License governance access boundary",()=>{
 it("requires authentication before listing license agreements",async()=>{
  const response=await request(app).get("/api/v1/licenses/507f1f77bcf86cd799439011");
  expect(response.status).toBe(401);
  expect(response.body.error.code).toBe("UNAUTHENTICATED");
 });
});
