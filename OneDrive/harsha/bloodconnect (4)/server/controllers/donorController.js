import { Donor } from "../models/Donor.js";
import { DonationHistory } from "../models/DonationHistory.js";
import { HttpError } from "../middleware/errorHandler.js";
import { escapeRegex, isValidObjectId } from "../middleware/sanitize.js";
import {
  BLOOD_GROUPS,
  calculateDistanceKm,
  evaluateCoordinationGuidance,
  getCompatibleDonorGroups,
  isValidBloodGroup
} from "../utils/bloodCompatibility.js";
import { resolveApproximateCoordinates } from "../utils/cityCoordinates.js";
import { uploadProfileImage } from "../services/cloudinaryService.js";
function serializePublicDonor(donor, distanceKm = null) {
  const d = donor;
  const guidance = evaluateCoordinationGuidance({
    age: d.age,
    lastDonationDate: d.lastDonationDate
  });
  return {
    id: d._id.toString(),
    userId: d.userId.toString(),
    displayName: d.fullName,
    bloodGroup: d.bloodGroup,
    city: d.city,
    state: d.state,
    pinCode: d.pinCode,
    approximateArea: d.approximateLocation,
    latitude: d.latitude,
    longitude: d.longitude,
    isAvailable: d.isAvailable,
    isVerified: d.isVerified,
    consentToContact: d.consentToContact,
    lastDonationDate: d.shareLastDonationDate ? d.lastDonationDate || null : null,
    shareLastDonationDate: Boolean(d.shareLastDonationDate),
    avatarUrl: d.avatarUrl || null,
    isDemoData: Boolean(d.isDemoData),
    distanceKm,
    guidance,
    updatedAt: d.updatedAt
  };
}
function serializePrivateDonor(donor) {
  const guidance = evaluateCoordinationGuidance({
    age: donor.age,
    lastDonationDate: donor.lastDonationDate
  });
  return {
    ...serializePublicDonor(donor),
    fullName: donor.fullName,
    age: donor.age,
    gender: donor.gender,
    phone: donor.phone,
    email: donor.email,
    approximateLocation: donor.approximateLocation,
    lastDonationDate: donor.lastDonationDate || null,
    guidance
  };
}
async function registerDonor(req, res, next) {
  try {
    if (!req.user) throw new HttpError(401, "Please sign in to register as a donor.");
    const existing = await Donor.findOne({ userId: req.user._id });
    if (existing) {
      throw new HttpError(
        409,
        "You already have a registered donor profile. Use your Donor Dashboard to update it."
      );
    }
    const {
      fullName,
      age,
      gender,
      bloodGroup,
      phone,
      email,
      city,
      state,
      pinCode,
      approximateLocation,
      lastDonationDate,
      shareLastDonationDate,
      isAvailable,
      consentToContact,
      latitude,
      longitude
    } = req.body;
    if (!consentToContact) {
      throw new HttpError(
        400,
        "Explicit consent to be contacted for blood coordination is required."
      );
    }
    const fallbackCoords = resolveApproximateCoordinates(
      String(city),
      String(state),
      Date.now() % 30
    );
    const parsedLat = typeof latitude === "number" ? latitude : fallbackCoords.lat;
    const parsedLng = typeof longitude === "number" ? longitude : fallbackCoords.lng;
    const donor = await Donor.create({
      userId: req.user._id,
      fullName: String(fullName).trim(),
      age: Number(age),
      gender: gender || "prefer-not-to-say",
      bloodGroup,
      phone: String(phone).trim(),
      email: String(email).trim().toLowerCase(),
      city: String(city).trim(),
      state: String(state).trim(),
      pinCode: String(pinCode).trim(),
      approximateLocation: String(approximateLocation).trim(),
      latitude: parsedLat,
      longitude: parsedLng,
      lastDonationDate: lastDonationDate ? new Date(lastDonationDate) : null,
      shareLastDonationDate: shareLastDonationDate !== false,
      isAvailable: isAvailable !== false,
      consentToContact: Boolean(consentToContact),
      isVerified: false,
      isDemoData: false
    });
    res.status(201).json({
      message: "Donor profile registered successfully. Your contact details remain private until you accept a request.",
      donor: serializePrivateDonor(donor)
    });
  } catch (err) {
    next(err);
  }
}
async function searchDonors(req, res, next) {
  try {
    const {
      bloodGroup,
      compatibleOnly,
      city,
      state,
      pinCode,
      availability,
      lat,
      lng,
      maxDistanceKm,
      sort = "relevance",
      page = "1",
      limit = "9"
    } = req.query;
    const filter = {
      consentToContact: true
    };
    const requestedGroup = typeof bloodGroup === "string" ? bloodGroup.trim() : "";
    const includeCompatible = compatibleOnly === "true";
    if (requestedGroup && isValidBloodGroup(requestedGroup)) {
      if (includeCompatible) {
        filter.bloodGroup = { $in: getCompatibleDonorGroups(requestedGroup) };
      } else {
        filter.bloodGroup = requestedGroup;
      }
    }
    if (typeof city === "string" && city.trim()) {
      filter.city = { $regex: escapeRegex(city.trim()), $options: "i" };
    }
    if (typeof state === "string" && state.trim()) {
      filter.state = { $regex: escapeRegex(state.trim()), $options: "i" };
    }
    if (typeof pinCode === "string" && pinCode.trim()) {
      filter.pinCode = { $regex: `^${escapeRegex(pinCode.trim())}`, $options: "i" };
    }
    if (availability === "available") {
      filter.isAvailable = true;
    } else if (availability === "unavailable") {
      filter.isAvailable = false;
    }
    const userLat = typeof lat === "string" && lat.trim() ? Number(lat) : null;
    const userLng = typeof lng === "string" && lng.trim() ? Number(lng) : null;
    const maxDist = typeof maxDistanceKm === "string" && maxDistanceKm.trim() ? Number(maxDistanceKm) : null;
    const allMatches = await Donor.find(filter).sort({ isVerified: -1, updatedAt: -1 }).lean();
    let enriched = allMatches.map((donor) => {
      let distanceKm = null;
      if (userLat !== null && userLng !== null && !Number.isNaN(userLat) && !Number.isNaN(userLng)) {
        distanceKm = calculateDistanceKm(userLat, userLng, donor.latitude, donor.longitude);
      }
      let relevanceScore = 0;
      if (donor.isAvailable) relevanceScore += 35;
      if (donor.isVerified) relevanceScore += 25;
      if (requestedGroup && donor.bloodGroup === requestedGroup) relevanceScore += 30;
      if (distanceKm !== null) {
        relevanceScore += Math.max(0, 20 - Math.floor(distanceKm / 10));
      }
      return {
        donor: serializePublicDonor(donor, distanceKm),
        distanceKm,
        relevanceScore
      };
    });
    if (maxDist !== null && !Number.isNaN(maxDist) && maxDist > 0 && userLat !== null && userLng !== null) {
      enriched = enriched.filter(
        (item) => item.distanceKm !== null && item.distanceKm <= maxDist
      );
    }
    if (sort === "distance") {
      enriched.sort((a, b) => (a.distanceKm ?? 99999) - (b.distanceKm ?? 99999));
    } else if (sort === "recent") {
      enriched.sort(
        (a, b) => new Date(b.donor.updatedAt).getTime() - new Date(a.donor.updatedAt).getTime()
      );
    } else {
      enriched.sort((a, b) => b.relevanceScore - a.relevanceScore);
    }
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(24, Math.max(1, Number(limit) || 9));
    const total = enriched.length;
    const totalPages = Math.max(1, Math.ceil(total / limitNum));
    const sliced = enriched.slice((pageNum - 1) * limitNum, pageNum * limitNum);
    const compatibleGroupsUsed = requestedGroup && isValidBloodGroup(requestedGroup) ? includeCompatible ? getCompatibleDonorGroups(requestedGroup) : [requestedGroup] : BLOOD_GROUPS;
    res.json({
      donors: sliced.map((s) => s.donor),
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages
      },
      compatibleGroupsUsed
    });
  } catch (err) {
    next(err);
  }
}
async function getDonorById(req, res, next) {
  try {
    const id = String(req.params.id);
    if (!isValidObjectId(id)) {
      throw new HttpError(400, "Invalid donor identifier.");
    }
    const donor = await Donor.findById(id);
    if (!donor) {
      throw new HttpError(404, "Donor profile not found.");
    }
    const isOwnerOrAdmin = req.user && (req.user.role === "admin" || req.user._id.toString() === donor.userId.toString());
    res.json({
      donor: isOwnerOrAdmin ? serializePrivateDonor(donor) : serializePublicDonor(donor)
    });
  } catch (err) {
    next(err);
  }
}
async function getMyDonorProfile(req, res, next) {
  try {
    if (!req.user) throw new HttpError(401, "Authentication required.");
    const donor = await Donor.findOne({ userId: req.user._id });
    if (!donor) {
      res.json({ donor: null, donations: [] });
      return;
    }
    const donations = await DonationHistory.find({ donorId: donor._id }).sort({ donationDate: -1 }).lean();
    res.json({
      donor: serializePrivateDonor(donor),
      donations
    });
  } catch (err) {
    next(err);
  }
}
async function updateMyDonorProfile(req, res, next) {
  try {
    if (!req.user) throw new HttpError(401, "Authentication required.");
    const donor = await Donor.findOne({ userId: req.user._id });
    if (!donor) {
      throw new HttpError(404, "Donor profile not found. Please register as a donor first.");
    }
    const allowedFields = [
      "fullName",
      "age",
      "gender",
      "bloodGroup",
      "phone",
      "city",
      "state",
      "pinCode",
      "approximateLocation",
      "shareLastDonationDate",
      "isAvailable",
      "consentToContact"
    ];
    for (const key of allowedFields) {
      if (req.body[key] !== void 0) {
        donor[key] = req.body[key];
      }
    }
    if (req.body.lastDonationDate !== void 0) {
      donor.lastDonationDate = req.body.lastDonationDate ? new Date(req.body.lastDonationDate) : null;
    }
    if (req.body.city || req.body.state) {
      const coords = resolveApproximateCoordinates(donor.city, donor.state, 3);
      donor.latitude = coords.lat;
      donor.longitude = coords.lng;
    }
    let uploadNote;
    if (typeof req.body.avatarDataUri === "string" && req.body.avatarDataUri.trim()) {
      const upload = await uploadProfileImage(req.body.avatarDataUri.trim());
      uploadNote = upload.note;
      if (upload.url) {
        donor.avatarUrl = upload.url;
      }
    }
    await donor.save();
    res.json({
      message: "Donor profile updated successfully.",
      donor: serializePrivateDonor(donor),
      ...uploadNote ? { uploadNote } : {}
    });
  } catch (err) {
    next(err);
  }
}
async function updateDonorAvailability(req, res, next) {
  try {
    if (!req.user) throw new HttpError(401, "Authentication required.");
    const donor = await Donor.findOne({ userId: req.user._id });
    if (!donor) {
      throw new HttpError(404, "Donor profile not found.");
    }
    const nextAvailable = Boolean(req.body.isAvailable);
    donor.isAvailable = nextAvailable;
    await donor.save();
    res.json({
      message: nextAvailable ? "You are now listed as available for emergency blood coordination." : "You are now paused from emergency donor searches and alerts.",
      donor: serializePrivateDonor(donor)
    });
  } catch (err) {
    next(err);
  }
}
async function logDonationHistory(req, res, next) {
  try {
    if (!req.user) throw new HttpError(401, "Authentication required.");
    const donor = await Donor.findOne({ userId: req.user._id });
    if (!donor) {
      throw new HttpError(404, "Please create a donor profile before logging donations.");
    }
    const { bloodBankOrHospital, city, donationDate, unitsDonated, notes } = req.body;
    const parsedDate = new Date(donationDate);
    const record = await DonationHistory.create({
      donorId: donor._id,
      userId: req.user._id,
      bloodGroup: donor.bloodGroup,
      unitsDonated: Number(unitsDonated) || 1,
      bloodBankOrHospital: String(bloodBankOrHospital).trim(),
      city: String(city || donor.city).trim(),
      donationDate: parsedDate,
      notes: notes ? String(notes).trim() : "",
      verifiedByBloodBank: false,
      isDemoData: false
    });
    if (!donor.lastDonationDate || parsedDate > donor.lastDonationDate) {
      donor.lastDonationDate = parsedDate;
      await donor.save();
    }
    res.status(201).json({
      message: "Donation entry recorded.",
      donation: record,
      donor: serializePrivateDonor(donor)
    });
  } catch (err) {
    next(err);
  }
}
export {
  getDonorById,
  getMyDonorProfile,
  logDonationHistory,
  registerDonor,
  searchDonors,
  updateDonorAvailability,
  updateMyDonorProfile
};
