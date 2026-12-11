import {beforeEach,describe,expect,it,vi} from "vitest";
import request from "supertest";

const mocks=vi.hoisted(()=>({
 verifyAccessToken:vi.fn(),
 sessionFindOne:vi.fn(),
 userFindOne:vi.fn(),
 membershipFindOne:vi.fn(),
 rightsHolderFind:vi.fn(),
 rightsHolderCount:vi.fn(),
 licenseFind:vi.fn(),
 licenseCount:vi.fn()
}));

vi.mock("./security/tokens.js",()=>({verifyAccessToken:mocks.verifyAccessToken}));
vi.mock("./models/index.js",()=>({
 Session:{findOne:mocks.sessionFindOne},
 User:{findOne:mocks.userFindOne},
 Membership:{findOne:mocks.membershipFindOne},
 Organization:{},
 RightsHolder:{find:mocks.rightsHolderFind,countDocuments:mocks.rightsHolderCount},
 ContentAsset:{},AssetOwnership:{},AssetEvidence:{},
 LicenseAgreement:{find:mocks.licenseFind,countDocuments:mocks.licenseCount},
 LicenseApproval:{},
 RoyaltyRule:{},UsageEvent:{}
}));

import {app} from "./app.js";

const organizationId="507f1f77bcf86cd799439011";
const userId="507f1f77bcf86cd799439012";

describe("organization-scoped router authorization",()=>{
 beforeEach(()=>{
  vi.clearAllMocks();
  mocks.verifyAccessToken.mockReturnValue({userId,sessionId:"507f1f77bcf86cd799439013"});
  mocks.sessionFindOne.mockResolvedValue({_id:"507f1f77bcf86cd799439013"});
  mocks.userFindOne.mockResolvedValue({_id:userId,status:"active"});
  mocks.membershipFindOne.mockReturnValue({lean:vi.fn().mockResolvedValue({organizationId,userId,role:"viewer",status:"active"})});
  mocks.rightsHolderFind.mockReturnValue({
   sort(){return this;},skip(){return this;},limit(){return {lean:vi.fn().mockResolvedValue([])}}
  });
  mocks.rightsHolderCount.mockResolvedValue(0);
  mocks.licenseFind.mockReturnValue({
   populate(){return this;},sort(){return this;},skip(){return this;},limit(){return {lean:vi.fn().mockResolvedValue([])}}
  });
  mocks.licenseCount.mockResolvedValue(0);
 });

 it("loads the organization ID from the rights route before resolving membership",async()=>{
  const response=await request(app)
   .get(`/api/v1/rights/${organizationId}/rights-holders`)
   .set("Authorization","Bearer valid-test-token");
  expect(response.status).toBe(200);
  expect(mocks.membershipFindOne).toHaveBeenCalledWith({organizationId,userId,status:"active"});
  expect(mocks.rightsHolderFind).toHaveBeenCalledWith({organizationId,status:"active"});
 });

 it("loads the organization ID from the license route before resolving membership",async()=>{
  const response=await request(app)
   .get(`/api/v1/licenses/${organizationId}`)
   .set("Authorization","Bearer valid-test-token");
  expect(response.status).toBe(200);
  expect(mocks.membershipFindOne).toHaveBeenCalledWith({organizationId,userId,status:"active"});
  expect(mocks.licenseFind).toHaveBeenCalledWith({organizationId});
 });

 it("rejects a user without active membership in the requested organization",async()=>{
  mocks.membershipFindOne.mockReturnValue({lean:vi.fn().mockResolvedValue(null)});
  const response=await request(app)
   .get(`/api/v1/rights/${organizationId}/rights-holders`)
   .set("Authorization","Bearer valid-test-token");
  expect(response.status).toBe(404);
  expect(response.body.error.code).toBe("ORGANIZATION_NOT_FOUND");
  expect(mocks.rightsHolderFind).not.toHaveBeenCalled();
 });
});
