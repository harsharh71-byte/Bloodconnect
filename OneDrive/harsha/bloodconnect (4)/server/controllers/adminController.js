import { User } from "../models/User.js";
import { Donor } from "../models/Donor.js";
import { BloodRequest } from "../models/BloodRequest.js";
import { DonationHistory } from "../models/DonationHistory.js";
import { ContactRequest } from "../models/ContactRequest.js";
import { HttpError } from "../middleware/errorHandler.js";
import { escapeRegex, isValidObjectId } from "../middleware/sanitize.js";
import { createAndEmitNotification } from "../services/notificationService.js";
import { BLOOD_GROUPS } from "../utils/bloodCompatibility.js";
async function getAdminDashboard(_req, res, next) {
  try {
    const [
      totalUsers,
      totalDonors,
      verifiedDonors,
      availableDonors,
      totalRequests,
      pendingRequests,
      verifiedRequests,
      fulfilledRequests,
      donorsByGroupRaw,
      recentRequests,
      recentUsers
    ] = await Promise.all([
      User.countDocuments(),
      Donor.countDocuments(),
      Donor.countDocuments({ isVerified: true }),
      Donor.countDocuments({ isAvailable: true }),
      BloodRequest.countDocuments(),
      BloodRequest.countDocuments({ status: "Pending" }),
      BloodRequest.countDocuments({ status: "Verified" }),
      BloodRequest.countDocuments({ status: "Fulfilled" }),
      Donor.aggregate([
        {
          $group: {
            _id: "$bloodGroup",
            total: { $sum: 1 },
            available: { $sum: { $cond: ["$isAvailable", 1, 0] } }
          }
        }
      ]),
      BloodRequest.find().sort({ createdAt: -1 }).limit(6).select("requestCode requiredBloodGroup hospitalName hospitalCity priority status createdAt isDemoData").lean(),
      User.find().sort({ createdAt: -1 }).limit(6).select("fullName email role city status createdAt isDemoData").lean()
    ]);
    const groupMap = /* @__PURE__ */ new Map();
    for (const row of donorsByGroupRaw) {
      groupMap.set(row._id, { total: row.total, available: row.available });
    }
    const donorsByBloodGroup = BLOOD_GROUPS.map((group) => ({
      bloodGroup: group,
      total: groupMap.get(group)?.total || 0,
      available: groupMap.get(group)?.available || 0
    }));
    res.json({
      metrics: {
        totalUsers,
        totalDonors,
        verifiedDonors,
        availableDonors,
        totalRequests,
        pendingRequests,
        verifiedRequests,
        fulfilledRequests
      },
      donorsByBloodGroup,
      recentActivity: {
        requests: recentRequests.map((r) => ({
          id: r._id.toString(),
          requestCode: r.requestCode,
          requiredBloodGroup: r.requiredBloodGroup,
          hospitalName: r.hospitalName,
          hospitalCity: r.hospitalCity,
          priority: r.priority,
          status: r.status,
          isDemoData: Boolean(r.isDemoData),
          createdAt: r.createdAt
        })),
        users: recentUsers.map((u) => ({
          id: u._id.toString(),
          fullName: u.fullName,
          email: u.email,
          role: u.role,
          city: u.city,
          status: u.status,
          isDemoData: Boolean(u.isDemoData),
          createdAt: u.createdAt
        }))
      }
    });
  } catch (err) {
    next(err);
  }
}
async function listAdminUsers(req, res, next) {
  try {
    const { search, role, status } = req.query;
    const filter = {};
    if (typeof role === "string" && role.trim()) filter.role = role.trim();
    if (typeof status === "string" && status.trim()) filter.status = status.trim();
    if (typeof search === "string" && search.trim()) {
      const rx = { $regex: escapeRegex(search.trim()), $options: "i" };
      filter.$or = [{ fullName: rx }, { email: rx }, { city: rx }];
    }
    const users = await User.find(filter).sort({ createdAt: -1 }).limit(100).lean();
    res.json({
      users: users.map((u) => ({
        id: u._id.toString(),
        fullName: u.fullName,
        email: u.email,
        phone: u.phone,
        city: u.city,
        state: u.state,
        role: u.role,
        status: u.status,
        isDemoData: Boolean(u.isDemoData),
        createdAt: u.createdAt
      }))
    });
  } catch (err) {
    next(err);
  }
}
async function listAdminDonors(req, res, next) {
  try {
    const { bloodGroup, verified } = req.query;
    const filter = {};
    if (typeof bloodGroup === "string" && bloodGroup.trim()) {
      filter.bloodGroup = bloodGroup.trim();
    }
    if (verified === "true") filter.isVerified = true;
    if (verified === "false") filter.isVerified = false;
    const donors = await Donor.find(filter).sort({ createdAt: -1 }).limit(100).lean();
    res.json({
      donors: donors.map((d) => ({
        id: d._id.toString(),
        userId: d.userId.toString(),
        fullName: d.fullName,
        age: d.age,
        bloodGroup: d.bloodGroup,
        city: d.city,
        state: d.state,
        pinCode: d.pinCode,
        isAvailable: d.isAvailable,
        isVerified: d.isVerified,
        consentToContact: d.consentToContact,
        lastDonationDate: d.lastDonationDate || null,
        isDemoData: Boolean(d.isDemoData),
        createdAt: d.createdAt
      }))
    });
  } catch (err) {
    next(err);
  }
}
async function listAdminRequests(req, res, next) {
  try {
    const { status, bloodGroup } = req.query;
    const filter = {};
    if (typeof status === "string" && status.trim()) filter.status = status.trim();
    if (typeof bloodGroup === "string" && bloodGroup.trim()) {
      filter.requiredBloodGroup = bloodGroup.trim();
    }
    const requests = await BloodRequest.find(filter).populate("requesterId", "fullName email").sort({ createdAt: -1 }).limit(100).lean();
    res.json({
      requests: requests.map((r) => ({
        id: r._id.toString(),
        requestCode: r.requestCode,
        patientIdentifier: r.patientIdentifier,
        requiredBloodGroup: r.requiredBloodGroup,
        unitsRequired: r.unitsRequired,
        hospitalName: r.hospitalName,
        hospitalCity: r.hospitalCity,
        hospitalState: r.hospitalState,
        priority: r.priority,
        status: r.status,
        contactPersonName: r.contactPersonName,
        contactPhone: r.contactPhone,
        notifiedDonorCount: r.notifiedDonorCount,
        requester: r.requesterId,
        isDemoData: Boolean(r.isDemoData),
        requiredDate: r.requiredDate,
        createdAt: r.createdAt
      }))
    });
  } catch (err) {
    next(err);
  }
}
async function updateUserStatus(req, res, next) {
  try {
    const id = String(req.params.id);
    if (!isValidObjectId(id)) throw new HttpError(400, "Invalid user ID.");
    const nextStatus = req.body.status === "suspended" ? "suspended" : "active";
    if (req.user && req.user._id.toString() === id && nextStatus === "suspended") {
      throw new HttpError(400, "Administrators cannot suspend their own active account.");
    }
    const user = await User.findByIdAndUpdate(
      id,
      { status: nextStatus },
      { new: true }
    );
    if (!user) throw new HttpError(404, "User not found.");
    res.json({
      message: `User account ${user.fullName} is now ${user.status}.`,
      user: {
        id: user._id.toString(),
        status: user.status
      }
    });
  } catch (err) {
    next(err);
  }
}
async function verifyDonorProfile(req, res, next) {
  try {
    const id = String(req.params.id);
    if (!isValidObjectId(id)) throw new HttpError(400, "Invalid donor ID.");
    const isVerified = Boolean(req.body.isVerified);
    const donor = await Donor.findById(id);
    if (!donor) throw new HttpError(404, "Donor profile not found.");
    donor.isVerified = isVerified;
    donor.verifiedBy = isVerified && req.user ? req.user._id : null;
    donor.verifiedAt = isVerified ? /* @__PURE__ */ new Date() : null;
    await donor.save();
    if (isVerified) {
      await createAndEmitNotification({
        userId: donor.userId,
        type: "donor_verified",
        title: "Your Donor Profile Has Been Verified",
        message: "A BloodConnect coordinator verified your donor profile. Your profile is now prioritized in compatible local emergency searches.",
        socketEvent: "donor:verified"
      });
    }
    res.json({
      message: isVerified ? `Donor profile for ${donor.fullName} verified.` : `Verification removed for ${donor.fullName}.`,
      donor: {
        id: donor._id.toString(),
        isVerified: donor.isVerified
      }
    });
  } catch (err) {
    next(err);
  }
}
async function generateAdminReport(_req, res, next) {
  try {
    const [
      totalUsers,
      totalDonors,
      verifiedDonors,
      requestsByStatus,
      totalContacts,
      acceptedContacts,
      recordedDonations
    ] = await Promise.all([
      User.countDocuments(),
      Donor.countDocuments(),
      Donor.countDocuments({ isVerified: true }),
      BloodRequest.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      ContactRequest.countDocuments(),
      ContactRequest.countDocuments({ status: "Accepted" }),
      DonationHistory.countDocuments()
    ]);
    const statusSummary = {};
    for (const row of requestsByStatus) {
      statusSummary[row._id] = row.count;
    }
    res.json({
      generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
      summary: {
        totalUsers,
        totalDonors,
        verifiedDonors,
        totalContactRequests: totalContacts,
        acceptedContactRequests: acceptedContacts,
        recordedDonationEntries: recordedDonations,
        requestsByStatus: statusSummary
      }
    });
  } catch (err) {
    next(err);
  }
}
export {
  generateAdminReport,
  getAdminDashboard,
  listAdminDonors,
  listAdminRequests,
  listAdminUsers,
  updateUserStatus,
  verifyDonorProfile
};
