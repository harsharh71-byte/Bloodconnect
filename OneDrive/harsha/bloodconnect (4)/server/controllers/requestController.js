import crypto from "node:crypto";
import { BloodRequest, REQUEST_STATUSES } from "../models/BloodRequest.js";
import { Donor } from "../models/Donor.js";
import { ContactRequest } from "../models/ContactRequest.js";
import { HttpError } from "../middleware/errorHandler.js";
import { escapeRegex, isValidObjectId } from "../middleware/sanitize.js";
import { resolveApproximateCoordinates } from "../utils/cityCoordinates.js";
import { matchAndNotifyEligibleDonors } from "../services/matchingService.js";
import { createAndEmitNotification } from "../services/notificationService.js";
import { emitToAdmins, emitToUser } from "../sockets/socketHandler.js";
import {
  getCompatibleRecipientGroups,
  isValidBloodGroup,
  scoreDonorForRequest
} from "../utils/bloodCompatibility.js";
function generateRequestCode() {
  const year = (/* @__PURE__ */ new Date()).getFullYear();
  const suffix = crypto.randomInt(1e3, 9999);
  return `BC-REQ-${year}-${suffix}`;
}
function serializeBloodRequest(reqDoc, includePrivateContact) {
  const r = reqDoc;
  return {
    id: r._id.toString(),
    requestCode: r.requestCode,
    requesterId: r.requesterId.toString(),
    patientIdentifier: includePrivateContact ? r.patientIdentifier : `Case ${r.requestCode.slice(-4)}`,
    requiredBloodGroup: r.requiredBloodGroup,
    unitsRequired: r.unitsRequired,
    hospitalName: r.hospitalName,
    hospitalCity: r.hospitalCity,
    hospitalState: r.hospitalState,
    hospitalAddress: r.hospitalAddress,
    pinCode: r.pinCode,
    latitude: r.latitude,
    longitude: r.longitude,
    requiredDate: r.requiredDate,
    priority: r.priority,
    contactPersonName: includePrivateContact ? r.contactPersonName : "Hospital Coordinator",
    contactPhone: includePrivateContact ? r.contactPhone : null,
    additionalInfo: r.additionalInfo || "",
    status: r.status,
    verifiedAt: r.verifiedAt || null,
    notifiedDonorCount: r.notifiedDonorCount || 0,
    isDemoData: Boolean(r.isDemoData),
    createdAt: r.createdAt,
    updatedAt: r.updatedAt
  };
}
async function createBloodRequest(req, res, next) {
  try {
    if (!req.user) throw new HttpError(401, "Please sign in to submit an emergency blood request.");
    const {
      patientIdentifier,
      requiredBloodGroup,
      unitsRequired,
      hospitalName,
      hospitalCity,
      hospitalState,
      hospitalAddress,
      pinCode,
      requiredDate,
      priority,
      contactPersonName,
      contactPhone,
      additionalInfo
    } = req.body;
    const coords = resolveApproximateCoordinates(
      String(hospitalCity),
      String(hospitalState || ""),
      Date.now() % 40
    );
    let requestCode = generateRequestCode();
    while (await BloodRequest.exists({ requestCode })) {
      requestCode = generateRequestCode();
    }
    const bloodRequest = await BloodRequest.create({
      requestCode,
      requesterId: req.user._id,
      patientIdentifier: String(patientIdentifier).trim(),
      requiredBloodGroup,
      unitsRequired: Number(unitsRequired),
      hospitalName: String(hospitalName).trim(),
      hospitalCity: String(hospitalCity).trim(),
      hospitalState: String(hospitalState || "").trim() || req.user.state,
      hospitalAddress: String(hospitalAddress).trim(),
      pinCode: String(pinCode).trim(),
      latitude: coords.lat,
      longitude: coords.lng,
      requiredDate: new Date(requiredDate),
      priority: priority || "Urgent",
      contactPersonName: String(contactPersonName).trim(),
      contactPhone: String(contactPhone).trim(),
      additionalInfo: additionalInfo ? String(additionalInfo).trim() : "",
      status: "Pending",
      isDemoData: false
    });
    const matchResult = await matchAndNotifyEligibleDonors(bloodRequest);
    bloodRequest.notifiedDonorCount = matchResult.notifiedCount;
    await bloodRequest.save();
    emitToAdmins("request:created", serializeBloodRequest(bloodRequest, true));
    res.status(201).json({
      message: `Emergency blood request ${bloodRequest.requestCode} submitted. ${matchResult.notifiedCount} compatible available local donor(s) were alerted.`,
      request: serializeBloodRequest(bloodRequest, true),
      matchedDonorsNotified: matchResult.notifiedCount
    });
  } catch (err) {
    next(err);
  }
}
async function listBloodRequests(req, res, next) {
  try {
    const { bloodGroup, city, status, priority, page = "1", limit = "12" } = req.query;
    const filter = {};
    if (typeof bloodGroup === "string" && isValidBloodGroup(bloodGroup.trim())) {
      filter.requiredBloodGroup = bloodGroup.trim();
    }
    if (typeof city === "string" && city.trim()) {
      filter.hospitalCity = { $regex: escapeRegex(city.trim()), $options: "i" };
    }
    if (typeof status === "string" && status.trim()) {
      filter.status = status.trim();
    } else {
      filter.status = { $in: ["Pending", "Verified", "Donor Contacted"] };
    }
    if (typeof priority === "string" && priority.trim()) {
      filter.priority = priority.trim();
    }
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(30, Math.max(1, Number(limit) || 12));
    const [requests, total] = await Promise.all([
      BloodRequest.find(filter).sort({ createdAt: -1 }).skip((pageNum - 1) * limitNum).limit(limitNum).lean(),
      BloodRequest.countDocuments(filter)
    ]);
    const isAuthenticated = Boolean(req.user);
    res.json({
      requests: requests.map((r) => serializeBloodRequest(r, isAuthenticated)),
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.max(1, Math.ceil(total / limitNum))
      }
    });
  } catch (err) {
    next(err);
  }
}
async function getMyBloodRequests(req, res, next) {
  try {
    if (!req.user) throw new HttpError(401, "Authentication required.");
    const requests = await BloodRequest.find({ requesterId: req.user._id }).sort({ createdAt: -1 }).lean();
    const requestIds = requests.map((r) => r._id);
    const contactRequests = await ContactRequest.find({
      bloodRequestId: { $in: requestIds }
    }).populate("donorId", "fullName bloodGroup city state isVerified").sort({ createdAt: -1 }).lean();
    const byReqId = /* @__PURE__ */ new Map();
    for (const cr of contactRequests) {
      const key = cr.bloodRequestId?.toString();
      if (!key) continue;
      if (!byReqId.has(key)) byReqId.set(key, []);
      byReqId.get(key).push({
        id: cr._id.toString(),
        status: cr.status,
        donorResponseNote: cr.donorResponseNote || "",
        sharedPhone: cr.status === "Accepted" ? cr.sharedPhone : null,
        sharedEmail: cr.status === "Accepted" ? cr.sharedEmail : null,
        respondedAt: cr.respondedAt || null,
        donor: cr.donorId
      });
    }
    res.json({
      requests: requests.map((r) => ({
        ...serializeBloodRequest(r, true),
        donorResponses: byReqId.get(r._id.toString()) || []
      }))
    });
  } catch (err) {
    next(err);
  }
}
async function getMatchingRequestsForDonor(req, res, next) {
  try {
    if (!req.user) throw new HttpError(401, "Authentication required.");
    const donor = await Donor.findOne({ userId: req.user._id }).lean();
    if (!donor) {
      res.json({ requests: [] });
      return;
    }
    const compatibleRecipientGroups = getCompatibleRecipientGroups(donor.bloodGroup);
    const openRequests = await BloodRequest.find({
      requiredBloodGroup: { $in: compatibleRecipientGroups },
      status: { $in: ["Pending", "Verified", "Donor Contacted"] },
      requesterId: { $ne: req.user._id }
    }).sort({ createdAt: -1 }).limit(20).lean();
    const scored = openRequests.map((r) => {
      const match = scoreDonorForRequest(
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
          requiredBloodGroup: r.requiredBloodGroup,
          hospitalCity: r.hospitalCity,
          hospitalState: r.hospitalState,
          pinCode: r.pinCode,
          latitude: r.latitude,
          longitude: r.longitude
        }
      );
      return {
        ...serializeBloodRequest(r, true),
        matchScore: match.score,
        exactBloodMatch: match.exactBloodMatch,
        distanceKm: match.distanceKm,
        matchReasons: match.reasons
      };
    }).sort((a, b) => b.matchScore - a.matchScore);
    res.json({ requests: scored });
  } catch (err) {
    next(err);
  }
}
async function getBloodRequestById(req, res, next) {
  try {
    const id = String(req.params.id);
    if (!isValidObjectId(id)) {
      throw new HttpError(400, "Invalid blood request ID.");
    }
    const request = await BloodRequest.findById(id);
    if (!request) {
      throw new HttpError(404, "Blood request not found.");
    }
    res.json({
      request: serializeBloodRequest(request, Boolean(req.user))
    });
  } catch (err) {
    next(err);
  }
}
async function updateBloodRequestDetails(req, res, next) {
  try {
    if (!req.user) throw new HttpError(401, "Authentication required.");
    const id = String(req.params.id);
    if (!isValidObjectId(id)) throw new HttpError(400, "Invalid request ID.");
    const request = await BloodRequest.findById(id);
    if (!request) throw new HttpError(404, "Blood request not found.");
    const isOwner = request.requesterId.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== "admin") {
      throw new HttpError(403, "Only the request creator or an administrator can edit this request.");
    }
    const updatable = [
      "unitsRequired",
      "hospitalName",
      "hospitalCity",
      "hospitalState",
      "hospitalAddress",
      "pinCode",
      "priority",
      "contactPersonName",
      "contactPhone",
      "additionalInfo"
    ];
    for (const key of updatable) {
      if (req.body[key] !== void 0) {
        request[key] = req.body[key];
      }
    }
    if (req.body.requiredDate) {
      request.requiredDate = new Date(req.body.requiredDate);
    }
    await request.save();
    res.json({
      message: "Emergency blood request updated.",
      request: serializeBloodRequest(request, true)
    });
  } catch (err) {
    next(err);
  }
}
async function updateBloodRequestStatus(req, res, next) {
  try {
    if (!req.user) throw new HttpError(401, "Authentication required.");
    const id = String(req.params.id);
    if (!isValidObjectId(id)) throw new HttpError(400, "Invalid request ID.");
    const nextStatus = String(req.body.status || "");
    if (!REQUEST_STATUSES.includes(nextStatus)) {
      throw new HttpError(400, `Invalid request status: ${nextStatus}`);
    }
    const request = await BloodRequest.findById(id);
    if (!request) throw new HttpError(404, "Blood request not found.");
    const isOwner = request.requesterId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === "admin";
    if (!isOwner && !isAdmin) {
      throw new HttpError(403, "Not authorized to change this request status.");
    }
    if (!isAdmin && !["Cancelled", "Fulfilled"].includes(nextStatus)) {
      throw new HttpError(
        403,
        "Only platform administrators can mark requests as Verified, Donor Contacted, or Expired."
      );
    }
    request.status = nextStatus;
    if (isAdmin && nextStatus === "Verified") {
      request.verifiedBy = req.user._id;
      request.verifiedAt = /* @__PURE__ */ new Date();
    }
    await request.save();
    const serialized = serializeBloodRequest(request, true);
    await createAndEmitNotification({
      userId: request.requesterId,
      type: "request_status",
      title: `Request ${request.requestCode} is now ${request.status}`,
      message: `Your emergency request for ${request.requiredBloodGroup} at ${request.hospitalName} was updated to "${request.status}".`,
      relatedRequestId: request._id,
      socketEvent: "request:statusUpdated",
      extraPayload: {
        requestId: request._id.toString(),
        requestCode: request.requestCode,
        status: request.status
      }
    });
    emitToUser(request.requesterId.toString(), "request:updated", serialized);
    emitToAdmins("request:updated", serialized);
    res.json({
      message: `Blood request status updated to ${request.status}.`,
      request: serialized
    });
  } catch (err) {
    next(err);
  }
}
async function deleteBloodRequest(req, res, next) {
  try {
    if (!req.user) throw new HttpError(401, "Authentication required.");
    const id = String(req.params.id);
    if (!isValidObjectId(id)) throw new HttpError(400, "Invalid request ID.");
    const request = await BloodRequest.findById(id);
    if (!request) throw new HttpError(404, "Blood request not found.");
    const isOwner = request.requesterId.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== "admin") {
      throw new HttpError(403, "Not authorized to delete this request.");
    }
    await BloodRequest.deleteOne({ _id: request._id });
    res.json({ message: "Emergency blood request deleted." });
  } catch (err) {
    next(err);
  }
}
export {
  createBloodRequest,
  deleteBloodRequest,
  getBloodRequestById,
  getMatchingRequestsForDonor,
  getMyBloodRequests,
  listBloodRequests,
  updateBloodRequestDetails,
  updateBloodRequestStatus
};
