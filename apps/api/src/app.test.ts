import {describe,expect,it} from "vitest";
import request from "supertest";
import {app} from "./app.js";
import {extractBearerToken} from "./middleware/auth.js";

describe("RightsHub API foundation",()=>{
 it("returns a database-independent health response",async()=>{
  const response=await request(app).get("/api/v1/health");
  expect(response.status).toBe(200);
  expect(response.body).toMatchObject({status:"ok",service:"rightshub-api"});
  expect(response.body.timestamp).toBeTypeOf("string");
 });
 it("returns structured not-found errors",async()=>{
  const response=await request(app).get("/api/v1/missing");
  expect(response.status).toBe(404);
  expect(response.body.error.code).toBe("NOT_FOUND");
 });
 it("does not expose the Express fingerprint header",async()=>{
  const response=await request(app).get("/api/v1/health");
  expect(response.headers["x-powered-by"]).toBeUndefined();
 });
});

describe("Protected RightsHub HTTP route contract",()=>{
 const org="507f1f77bcf86cd799439011";
 const user="507f1f77bcf86cd799439012";
 const asset="507f1f77bcf86cd799439013";
 const license="507f1f77bcf86cd799439014";
 const rights=`/api/v1/rights/${org}`;
 const licenses=`/api/v1/licenses/${org}`;
 const royalties=`/api/v1/royalties/${org}`;

 it("rejects unauthenticated requests across all protected route families and methods",async()=>{
  const responses=await Promise.all([
   request(app).get("/api/v1/auth/me"),
   request(app).post("/api/v1/auth/logout-all"),
   request(app).post("/api/v1/auth/organizations").send({name:"Example organization"}),
   request(app).get(`/api/v1/auth/organizations/${org}/members`),
   request(app).patch(`/api/v1/auth/organizations/${org}/members/${user}/role`).send({role:"viewer"}),

   request(app).get(`${rights}/rights-holders`),
   request(app).post(`${rights}/rights-holders`).send({}),
   request(app).get(`${rights}/assets`),
   request(app).post(`${rights}/assets`).send({}),
   request(app).get(`${rights}/assets/${asset}`),
   request(app).patch(`${rights}/assets/${asset}`).send({title:"Changed"}),
   request(app).post(`${rights}/assets/${asset}/ownership`).send({}),
   request(app).post(`${rights}/assets/${asset}/evidence`).send({}),

   request(app).get(licenses),
   request(app).post(licenses).send({}),
   request(app).get(`${licenses}/${license}`),
   request(app).patch(`${licenses}/${license}`).send({title:"Changed"}),
   request(app).post(`${licenses}/${license}/submit`),
   request(app).patch(`${licenses}/${license}/decision`).send({decision:"approved"}),
   request(app).post(`${licenses}/${license}/activate`),
   request(app).post(`${licenses}/${license}/terminate`).send({comment:"No longer required"}),

   request(app).get(`${royalties}/rules`),
   request(app).post(`${royalties}/rules`).send({}),
   request(app).post(`${royalties}/usage`).send({}),
   request(app).get(`${royalties}/usage`),
   request(app).get(`${royalties}/reports`)
  ]);

  expect(responses).toHaveLength(26);
  for(const response of responses){
   expect(response.status).toBe(401);
   expect(response.body.error.code).toBe("UNAUTHENTICATED");
  }
 });

 it("rejects malformed bearer credentials before querying tenant resources",async()=>{
  const response=await request(app).get(`${rights}/assets`).set("Authorization","Bearer not-a-valid-jwt");
  expect(response.status).toBe(401);
  expect(response.body.error.code).toBe("UNAUTHENTICATED");
 });
});

describe("Bearer authorization header parsing",()=>{
 it("extracts bearer tokens case-insensitively with normal whitespace",()=>{
  expect(extractBearerToken("Bearer abc.def.ghi")).toBe("abc.def.ghi");
  expect(extractBearerToken("bearer   abc.def.ghi")).toBe("abc.def.ghi");
 });
 it("does not strip non-bearer authorization schemes",()=>{
  expect(extractBearerToken("Basic abc")).toBe("Basic abc");
  expect(extractBearerToken(undefined)).toBeUndefined();
 });
});
