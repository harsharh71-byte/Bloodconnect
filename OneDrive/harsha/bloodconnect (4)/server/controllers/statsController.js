import { Donor } from "../models/Donor.js";
import { BloodRequest } from "../models/BloodRequest.js";
import { DonationHistory } from "../models/DonationHistory.js";
import { getDatabaseMode } from "../config/db.js";
async function getPublicPlatformStats(_req, res, next) {
  try {
    const [
      registeredDonors,
      availableDonors,
      distinctBloodGroups,
      fulfilledRequests,
      activeRequests,
      donationUnitsAgg,
      demoDonorCount
    ] = await Promise.all([
      Donor.countDocuments(),
      Donor.countDocuments({ isAvailable: true, consentToContact: true }),
      Donor.distinct("bloodGroup", { isAvailable: true, consentToContact: true }),
      BloodRequest.countDocuments({ status: "Fulfilled" }),
      BloodRequest.countDocuments({ status: { $in: ["Pending", "Verified", "Donor Contacted"] } }),
      DonationHistory.aggregate([
        { $group: { _id: null, totalUnits: { $sum: "$unitsDonated" } } }
      ]),
      Donor.countDocuments({ isDemoData: true })
    ]);
    const totalRecordedUnits = donationUnitsAgg[0]?.totalUnits || 0;
    const livesSupported = fulfilledRequests + totalRecordedUnits;
    res.json({
      registeredDonors,
      availableDonors,
      successfulRequests: fulfilledRequests,
      activeRequests,
      availableBloodGroupsCount: distinctBloodGroups.length,
      availableBloodGroups: distinctBloodGroups,
      livesSupported,
      includesDemoData: demoDonorCount > 0,
      databaseMode: getDatabaseMode()
    });
  } catch (err) {
    next(err);
  }
}
export {
  getPublicPlatformStats
};
