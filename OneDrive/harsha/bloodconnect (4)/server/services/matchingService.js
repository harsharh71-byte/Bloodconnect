import { Donor } from "../models/Donor.js";
import {
  getCompatibleDonorGroups,
  scoreDonorForRequest,
  CLINICAL_DISCLAIMER
} from "../utils/bloodCompatibility.js";
import { createAndEmitNotification } from "./notificationService.js";
import { sendEmailNotification } from "./emailService.js";
async function matchAndNotifyEligibleDonors(request) {
  const compatibleGroups = getCompatibleDonorGroups(request.requiredBloodGroup);
  const candidateDonors = await Donor.find({
    bloodGroup: { $in: compatibleGroups },
    isAvailable: true,
    consentToContact: true,
    userId: { $ne: request.requesterId }
  }).lean();
  const scored = candidateDonors.map((donor) => ({
    donor,
    match: scoreDonorForRequest(
      {
        id: donor._id.toString(),
        bloodGroup: donor.bloodGroup,
        city: donor.city,
        state: donor.state,
        pinCode: donor.pinCode,
        isAvailable: donor.isAvailable,
        consentToContact: donor.consentToContact,
        isVerified: donor.isVerified,
        age: donor.age,
        lastDonationDate: donor.lastDonationDate,
        latitude: donor.latitude,
        longitude: donor.longitude
      },
      {
        requiredBloodGroup: request.requiredBloodGroup,
        hospitalCity: request.hospitalCity,
        hospitalState: request.hospitalState,
        pinCode: request.pinCode,
        latitude: request.latitude,
        longitude: request.longitude
      }
    )
  })).filter((item) => item.match.eligibleForAlert).sort((a, b) => b.match.score - a.match.score).slice(0, 25);
  const matchedDonorIds = [];
  for (const item of scored) {
    const { donor, match } = item;
    matchedDonorIds.push(donor._id.toString());
    const title = `${request.priority} ${request.requiredBloodGroup} Blood Needed in ${request.hospitalCity}`;
    const message = `${request.hospitalName} (${request.hospitalCity}) requires ${request.unitsRequired} unit(s) of ${request.requiredBloodGroup} (${match.exactBloodMatch ? "exact match" : `compatible with your ${donor.bloodGroup}`}). Request ID: ${request.requestCode}.`;
    await createAndEmitNotification({
      userId: donor.userId,
      type: "emergency_match",
      title,
      message,
      relatedRequestId: request._id,
      socketEvent: "emergency:match",
      extraPayload: {
        requestCode: request.requestCode,
        requiredBloodGroup: request.requiredBloodGroup,
        hospitalName: request.hospitalName,
        hospitalCity: request.hospitalCity,
        priority: request.priority,
        matchScore: match.score,
        distanceKm: match.distanceKm
      }
    });
    await sendEmailNotification({
      to: donor.email,
      subject: `[BloodConnect] ${title}`,
      text: `${message}

${CLINICAL_DISCLAIMER}`
    });
  }
  return {
    notifiedCount: matchedDonorIds.length,
    matchedDonorIds
  };
}
export {
  matchAndNotifyEligibleDonors
};
