import { describe, expect, it } from "vitest";
import { exceedsOwnershipCapacity, isTransactionUnavailable } from "./ownership-concurrency.js";

describe("ownership allocation concurrency guards", () => {
  it("allows allocations that total exactly 100 percent", () => {
    expect(exceedsOwnershipCapacity([60, 25], 15)).toBe(false);
  });

  it("rejects an allocation that would exceed 100 percent", () => {
    expect(exceedsOwnershipCapacity([60, 25], 15.01)).toBe(true);
  });

  it("uses a small tolerance for floating point share arithmetic", () => {
    expect(exceedsOwnershipCapacity([33.3333, 33.3333], 33.3334)).toBe(false);
    expect(exceedsOwnershipCapacity([33.3333, 33.3333], 33.334)).toBe(true);
  });

  it("detects MongoDB deployments that cannot run transactions", () => {
    expect(isTransactionUnavailable({
      code: 20,
      message: "Transaction numbers are only allowed on a replica set member or mongos"
    })).toBe(true);
    expect(isTransactionUnavailable(new Error("ordinary database timeout"))).toBe(false);
    expect(isTransactionUnavailable(null)).toBe(false);
  });
});
