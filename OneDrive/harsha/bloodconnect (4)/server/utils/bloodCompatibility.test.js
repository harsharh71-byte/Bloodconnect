import test from "node:test";
import assert from "node:assert/strict";
import {
  BLOOD_GROUPS,
  calculateDistanceKm,
  evaluateCoordinationGuidance,
  getCompatibleDonorGroups,
  getCompatibleRecipientGroups,
  isDonorCompatible,
  scoreDonorForRequest
} from "./bloodCompatibility.js";
test("O- is universal RBC donor and can only receive from O-", () => {
  assert.deepEqual([...getCompatibleDonorGroups("O-")], ["O-"]);
  assert.deepEqual(getCompatibleRecipientGroups("O-"), [...BLOOD_GROUPS]);
});
test("AB+ is universal RBC recipient and can only donate to AB+", () => {
  assert.equal(getCompatibleDonorGroups("AB+").length, 8);
  assert.deepEqual(getCompatibleRecipientGroups("AB+"), ["AB+"]);
});
test("A+ recipient accepts A+, A-, O+, O- and rejects B+ and AB+", () => {
  assert.equal(isDonorCompatible("A+", "A+"), true);
  assert.equal(isDonorCompatible("A-", "A+"), true);
  assert.equal(isDonorCompatible("O+", "A+"), true);
  assert.equal(isDonorCompatible("O-", "A+"), true);
  assert.equal(isDonorCompatible("B+", "A+"), false);
  assert.equal(isDonorCompatible("AB+", "A+"), false);
  assert.equal(isDonorCompatible("AB-", "A+"), false);
});
test("B- recipient accepts only B- and O-", () => {
  assert.deepEqual([...getCompatibleDonorGroups("B-")], ["B-", "O-"]);
  assert.equal(isDonorCompatible("B+", "B-"), false);
  assert.equal(isDonorCompatible("O+", "B-"), false);
});
test("Haversine distance returns 0 for identical coordinates and accurate km for Austin to Dallas", () => {
  assert.equal(calculateDistanceKm(30.2672, -97.7431, 30.2672, -97.7431), 0);
  const dist = calculateDistanceKm(30.2672, -97.7431, 32.7767, -96.797);
  assert.ok(dist > 280 && dist < 310, `Expected ~293km, got ${dist}`);
});
test("evaluateCoordinationGuidance flags donations within 56 days without claiming medical clearance", () => {
  const ref = /* @__PURE__ */ new Date("2026-12-11T00:00:00Z");
  const recent = evaluateCoordinationGuidance(
    { age: 29, lastDonationDate: "2026-11-20T00:00:00Z" },
    ref
  );
  assert.equal(recent.requiresIntervalConfirmation, true);
  assert.equal(recent.daysSinceLastDonation, 21);
  assert.ok(recent.disclaimer.includes("qualified medical personnel"));
  const older = evaluateCoordinationGuidance(
    { age: 29, lastDonationDate: "2026-09-01T00:00:00Z" },
    ref
  );
  assert.equal(older.requiresIntervalConfirmation, false);
  assert.ok((older.daysSinceLastDonation ?? 0) >= 100);
});
test("scoreDonorForRequest prioritizes exact verified local donors and blocks unavailable or unconsented donors", () => {
  const ref = /* @__PURE__ */ new Date("2026-12-11T00:00:00Z");
  const req = {
    requiredBloodGroup: "A+",
    hospitalCity: "Boston",
    hospitalState: "Massachusetts",
    pinCode: "02114",
    latitude: 42.3601,
    longitude: -71.0589
  };
  const exactLocal = scoreDonorForRequest(
    {
      id: "d1",
      bloodGroup: "A+",
      city: "Boston",
      state: "Massachusetts",
      pinCode: "02115",
      isAvailable: true,
      consentToContact: true,
      isVerified: true,
      lastDonationDate: "2026-08-01",
      latitude: 42.3467,
      longitude: -71.0972
    },
    req,
    ref
  );
  assert.equal(exactLocal.eligibleForAlert, true);
  assert.equal(exactLocal.exactBloodMatch, true);
  assert.ok(exactLocal.score >= 90);
  const universalLocal = scoreDonorForRequest(
    {
      id: "d2",
      bloodGroup: "O-",
      city: "Boston",
      state: "Massachusetts",
      pinCode: "02116",
      isAvailable: true,
      consentToContact: true,
      isVerified: true,
      lastDonationDate: "2026-08-01",
      latitude: 42.3505,
      longitude: -71.0765
    },
    req,
    ref
  );
  assert.equal(universalLocal.eligibleForAlert, true);
  assert.equal(universalLocal.exactBloodMatch, false);
  assert.ok(exactLocal.score > universalLocal.score);
  const unavailable = scoreDonorForRequest(
    {
      id: "d3",
      bloodGroup: "A+",
      city: "Boston",
      state: "Massachusetts",
      pinCode: "02114",
      isAvailable: false,
      consentToContact: true,
      isVerified: true
    },
    req,
    ref
  );
  assert.equal(unavailable.eligibleForAlert, false);
  const noConsent = scoreDonorForRequest(
    {
      id: "d4",
      bloodGroup: "A+",
      city: "Boston",
      state: "Massachusetts",
      pinCode: "02114",
      isAvailable: true,
      consentToContact: false,
      isVerified: true
    },
    req,
    ref
  );
  assert.equal(noConsent.eligibleForAlert, false);
  const incompatible = scoreDonorForRequest(
    {
      id: "d5",
      bloodGroup: "B+",
      city: "Boston",
      state: "Massachusetts",
      pinCode: "02114",
      isAvailable: true,
      consentToContact: true,
      isVerified: true
    },
    req,
    ref
  );
  assert.equal(incompatible.eligibleForAlert, false);
});
