const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const COMPATIBLE_DONOR_GROUPS_FOR_RECIPIENT = {
  "O-": ["O-"],
  "O+": ["O+", "O-"],
  "A-": ["A-", "O-"],
  "A+": ["A+", "A-", "O+", "O-"],
  "B-": ["B-", "O-"],
  "B+": ["B+", "B-", "O+", "O-"],
  "AB-": ["AB-", "A-", "B-", "O-"],
  "AB+": ["AB+", "AB-", "A+", "A-", "B+", "B-", "O+", "O-"]
};
const CLINICAL_DISCLAIMER = "BloodConnect coordinates contact between recipients and potential donors. Final donor eligibility, donation interval clearance, and cross-match compatibility must be confirmed by qualified medical personnel or the blood bank.";
const WHOLE_BLOOD_INTERVAL_DAYS = 56;
function isValidBloodGroup(group) {
  return BLOOD_GROUPS.includes(group);
}
function getCompatibleDonorGroups(recipientGroup) {
  return COMPATIBLE_DONOR_GROUPS_FOR_RECIPIENT[recipientGroup] ?? [];
}
function isDonorCompatible(donorGroup, recipientGroup) {
  return getCompatibleDonorGroups(recipientGroup).includes(donorGroup);
}
function getCompatibleRecipientGroups(donorGroup) {
  return BLOOD_GROUPS.filter((recipientGroup) => isDonorCompatible(donorGroup, recipientGroup));
}
function calculateDistanceKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => deg * Math.PI / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}
function evaluateCoordinationGuidance(input, referenceDate = /* @__PURE__ */ new Date()) {
  const guidanceNotes = [];
  let daysSinceLastDonation = null;
  let requiresIntervalConfirmation = false;
  if (input.lastDonationDate) {
    const lastDate = input.lastDonationDate instanceof Date ? input.lastDonationDate : new Date(input.lastDonationDate);
    if (!Number.isNaN(lastDate.getTime())) {
      const diffMs = referenceDate.getTime() - lastDate.getTime();
      daysSinceLastDonation = Math.floor(diffMs / (1e3 * 60 * 60 * 24));
      if (daysSinceLastDonation >= 0 && daysSinceLastDonation < WHOLE_BLOOD_INTERVAL_DAYS) {
        requiresIntervalConfirmation = true;
        guidanceNotes.push(
          `Last recorded donation was ${daysSinceLastDonation} days ago; confirm standard 56-day whole-blood interval with the blood bank.`
        );
      }
    }
  }
  if (typeof input.age === "number" && (input.age < 18 || input.age > 65)) {
    guidanceNotes.push("Verify local blood bank age eligibility guidelines before donation.");
  }
  if (guidanceNotes.length === 0) {
    guidanceNotes.push("No coordination flags noted; final screening is performed by the blood bank.");
  }
  return {
    requiresIntervalConfirmation,
    daysSinceLastDonation,
    guidanceNotes,
    disclaimer: CLINICAL_DISCLAIMER
  };
}
function scoreDonorForRequest(donor, request, referenceDate = /* @__PURE__ */ new Date()) {
  const exactBloodMatch = donor.bloodGroup === request.requiredBloodGroup;
  const compatibleBloodMatch = isDonorCompatible(donor.bloodGroup, request.requiredBloodGroup);
  const guidance = evaluateCoordinationGuidance(
    { age: donor.age, lastDonationDate: donor.lastDonationDate },
    referenceDate
  );
  const reasons = [];
  let distanceKm = null;
  if (typeof donor.latitude === "number" && typeof donor.longitude === "number" && typeof request.latitude === "number" && typeof request.longitude === "number") {
    distanceKm = calculateDistanceKm(
      donor.latitude,
      donor.longitude,
      request.latitude,
      request.longitude
    );
  }
  if (!compatibleBloodMatch) {
    return {
      donorId: donor.id,
      eligibleForAlert: false,
      exactBloodMatch: false,
      compatibleBloodMatch: false,
      distanceKm,
      score: 0,
      reasons: ["Incompatible blood group"],
      guidance
    };
  }
  if (!donor.isAvailable || !donor.consentToContact) {
    return {
      donorId: donor.id,
      eligibleForAlert: false,
      exactBloodMatch,
      compatibleBloodMatch: true,
      distanceKm,
      score: 0,
      reasons: [
        !donor.isAvailable ? "Donor currently marked unavailable" : "No contact consent on file"
      ],
      guidance
    };
  }
  if (guidance.requiresIntervalConfirmation) {
    return {
      donorId: donor.id,
      eligibleForAlert: false,
      exactBloodMatch,
      compatibleBloodMatch: true,
      distanceKm,
      score: 0,
      reasons: ["Recent donation within 56-day interval \u2014 excluded from automated alerts"],
      guidance
    };
  }
  let score = 0;
  if (exactBloodMatch) {
    score += 45;
    reasons.push(`Exact blood group match (${donor.bloodGroup})`);
  } else {
    score += 30;
    reasons.push(`RBC-compatible donor (${donor.bloodGroup} -> ${request.requiredBloodGroup})`);
  }
  const sameCity = donor.city.trim().toLowerCase() === request.hospitalCity.trim().toLowerCase();
  const sameState = Boolean(request.hospitalState) && donor.state.trim().toLowerCase() === (request.hospitalState || "").trim().toLowerCase();
  const samePinPrefix = Boolean(request.pinCode) && donor.pinCode.trim().slice(0, 3) === (request.pinCode || "").trim().slice(0, 3);
  if (samePinPrefix) {
    score += 20;
    reasons.push("Same postal zone");
  }
  if (sameCity) {
    score += 20;
    reasons.push(`Located in ${donor.city}`);
  } else if (sameState) {
    score += 8;
    reasons.push(`Same state (${donor.state})`);
  }
  if (distanceKm !== null) {
    if (distanceKm <= 15) {
      score += 15;
      reasons.push(`Approx. ${distanceKm} km away`);
    } else if (distanceKm <= 50) {
      score += 8;
      reasons.push(`Approx. ${distanceKm} km away`);
    } else if (distanceKm <= 150) {
      score += 3;
      reasons.push(`Approx. ${distanceKm} km away`);
    }
  }
  if (donor.isVerified) {
    score += 10;
    reasons.push("Verified donor profile");
  }
  const geographicallyRelevant = sameCity || sameState || samePinPrefix || distanceKm !== null && distanceKm <= 120;
  return {
    donorId: donor.id,
    eligibleForAlert: geographicallyRelevant,
    exactBloodMatch,
    compatibleBloodMatch: true,
    distanceKm,
    score: Math.min(100, score),
    reasons,
    guidance
  };
}
export {
  BLOOD_GROUPS,
  CLINICAL_DISCLAIMER,
  COMPATIBLE_DONOR_GROUPS_FOR_RECIPIENT,
  WHOLE_BLOOD_INTERVAL_DAYS,
  calculateDistanceKm,
  evaluateCoordinationGuidance,
  getCompatibleDonorGroups,
  getCompatibleRecipientGroups,
  isDonorCompatible,
  isValidBloodGroup,
  scoreDonorForRequest
};
