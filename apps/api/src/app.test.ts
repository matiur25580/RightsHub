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
