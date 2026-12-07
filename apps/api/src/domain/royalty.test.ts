import {describe,expect,it} from "vitest";
import {calculateRoyalty} from "./royalty.js";
describe("deterministic royalty calculation",()=>{
 it("applies gross revenue percentage and ownership allocation",()=>{
  expect(calculateRoyalty({calculation:"gross_percentage",rate:12.5,grossRevenue:1000,netRevenue:800,units:50,ownershipShare:40})).toEqual({basis:1000,royaltyAmount:50});
 });
 it("uses net revenue for net-based agreements",()=>{
  expect(calculateRoyalty({calculation:"net_percentage",rate:10,grossRevenue:1000,netRevenue:725.5,units:10,ownershipShare:100})).toEqual({basis:725.5,royaltyAmount:72.55});
 });
 it("calculates a fixed amount per unit and rounds to cents",()=>{
  expect(calculateRoyalty({calculation:"per_unit",rate:0.125,grossRevenue:0,netRevenue:0,units:100,ownershipShare:50})).toEqual({basis:100,royaltyAmount:6.25});
 });
 it("rejects percentage rates over 100 percent",()=>{
  expect(()=>calculateRoyalty({calculation:"gross_percentage",rate:101,grossRevenue:10,netRevenue:10,units:1,ownershipShare:100})).toThrow();
 });
 it("rejects invalid ownership shares",()=>{
  expect(()=>calculateRoyalty({calculation:"net_percentage",rate:10,grossRevenue:10,netRevenue:5,units:1,ownershipShare:101})).toThrow();
 });
});
