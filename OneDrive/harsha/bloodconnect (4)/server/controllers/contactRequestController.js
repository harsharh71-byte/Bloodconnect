import { ContactRequest } from "../models/ContactRequest.js";
import { Donor } from "../models/Donor.js";
import { BloodRequest } from "../models/BloodRequest.js";
import { HttpError } from "../middleware/errorHandler.js";
import { isValidObjectId } from "../middleware/sanitize.js";
import { createAndEmitNotification } from "../services/notificationService.js";
import { sendEmailNotification } from "../services/emailService.js";
import { CLINICAL_DISCLAIMER } from "../utils/bloodCompatibility.js";
async function createContactRequest(req, res, next) {
  try {
    if (!req.user) {
      throw new HttpError(401, "Please sign in to send a consent-based donor contact request.");
    }
    const { donorId, bloodRequestId, message, hospitalName, requiredBloodGroup } = req.body;
    if (!isValidObjectId(String(donorId))) {
      throw new HttpError(400, "Invalid donor identifier.");
    }
    const donor = await Donor.findById(donorId);
    if (!donor) {
      throw new HttpError(404, "Donor profile not found.");
    }
    if (!donor.consentToContact) {
      throw new HttpError(403, "This donor has not consented to contact requests.");
    }
    if (donor.userId.toString() === req.user._id.toString()) {
      throw new HttpError(400, "You cannot send a contact request to your own donor profile.");
    }
    let linkedRequest = null;
    if (bloodRequestId && isValidObjectId(String(bloodRequestId))) {
      linkedRequest = await BloodRequest.findById(bloodRequestId);
    }
    const contactRequest = await ContactRequest.create({
      requesterId: req.user._id,
      donorId: donor._id,
      donorUserId: donor.userId,
      bloodRequestId: linkedRequest ? linkedRequest._id : null,
      message: String(message).trim(),
      hospitalName: (hospitalName ? String(hospitalName).trim() : linkedRequest?.hospitalName) || "",
      requiredBloodGroup: (requiredBloodGroup ? String(requiredBloodGroup).trim() : linkedRequest?.requiredBloodGroup) || donor.bloodGroup,
      status: "Pending",
      isDemoData: false
    });
    await createAndEmitNotification({
      userId: donor.userId,
      type: "contact_request",
      title: `New Blood Coordination Contact Request`,
      message: `${req.user.fullName} requested your consent to coordinate blood donation${contactRequest.hospitalName ? ` for ${contactRequest.hospitalName}` : ""}. Your contact details stay private until you accept.`,
      relatedRequestId: linkedRequest ? linkedRequest._id : null,
      relatedContactRequestId: contactRequest._id,
      socketEvent: "contact:new"
    });
    await sendEmailNotification({
      to: donor.email,
      subject: "[BloodConnect] New Consent-Based Contact Request",
      text: `${req.user.fullName} sent you a contact request:
"${contactRequest.message}"

Sign in to your BloodConnect Donor Dashboard to accept or decline.

${CLINICAL_DISCLAIMER}`
    });
    res.status(201).json({
      message: "Contact request sent to donor. Their phone and email remain private unless they explicitly accept.",
      contactRequest: {
        id: contactRequest._id.toString(),
        status: contactRequest.status,
        donorName: donor.fullName,
        bloodGroup: donor.bloodGroup,
        createdAt: contactRequest.createdAt
      }
    });
  } catch (err) {
    next(err);
  }
}
async function listContactRequests(req, res, next) {
  try {
    if (!req.user) throw new HttpError(401, "Authentication required.");
    const [incoming, outgoing] = await Promise.all([
      ContactRequest.find({ donorUserId: req.user._id }).populate("requesterId", "fullName city state role").populate("bloodRequestId", "requestCode hospitalName requiredBloodGroup priority status").sort({ createdAt: -1 }).lean(),
      ContactRequest.find({ requesterId: req.user._id }).populate("donorId", "fullName bloodGroup city state isVerified isAvailable").populate("bloodRequestId", "requestCode hospitalName requiredBloodGroup priority status").sort({ createdAt: -1 }).lean()
    ]);
    res.json({
      incoming: incoming.map((item) => ({
        id: item._id.toString(),
        requester: item.requesterId,
        bloodRequest: item.bloodRequestId || null,
        message: item.message,
        hospitalName: item.hospitalName,
        requiredBloodGroup: item.requiredBloodGroup,
        status: item.status,
        donorResponseNote: item.donorResponseNote || "",
        respondedAt: item.respondedAt || null,
        isDemoData: Boolean(item.isDemoData),
        createdAt: item.createdAt
      })),
      outgoing: outgoing.map((item) => ({
        id: item._id.toString(),
        donor: item.donorId,
        bloodRequest: item.bloodRequestId || null,
        message: item.message,
        hospitalName: item.hospitalName,
        requiredBloodGroup: item.requiredBloodGroup,
        status: item.status,
        donorResponseNote: item.donorResponseNote || "",
        // Shared strictly when donor explicitly accepted
        sharedPhone: item.status === "Accepted" ? item.sharedPhone : null,
        sharedEmail: item.status === "Accepted" ? item.sharedEmail : null,
        respondedAt: item.respondedAt || null,
        isDemoData: Boolean(item.isDemoData),
        createdAt: item.createdAt
      }))
    });
  } catch (err) {
    next(err);
  }
}
async function respondToContactRequest(req, res, next) {
  try {
    if (!req.user) throw new HttpError(401, "Authentication required.");
    const id = String(req.params.id);
    if (!isValidObjectId(id)) throw new HttpError(400, "Invalid contact request ID.");
    const action = String(req.body.status || "");
    if (action !== "Accepted" && action !== "Declined") {
      throw new HttpError(400, "Status must be either Accepted or Declined.");
    }
    const contactRequest = await ContactRequest.findById(id);
    if (!contactRequest) {
      throw new HttpError(404, "Contact request not found.");
    }
    if (contactRequest.donorUserId.toString() !== req.user._id.toString()) {
      throw new HttpError(403, "Only the targeted donor can respond to this contact request.");
    }
    const donor = await Donor.findById(contactRequest.donorId);
    if (!donor) {
      throw new HttpError(404, "Associated donor profile not found.");
    }
    contactRequest.status = action;
    contactRequest.donorResponseNote = req.body.responseNote ? String(req.body.responseNote).trim() : "";
    contactRequest.respondedAt = /* @__PURE__ */ new Date();
    if (action === "Accepted") {
      contactRequest.sharedPhone = donor.phone;
      contactRequest.sharedEmail = donor.email;
      if (contactRequest.bloodRequestId) {
        const linked = await BloodRequest.findById(contactRequest.bloodRequestId);
        if (linked && (linked.status === "Pending" || linked.status === "Verified")) {
          linked.status = "Donor Contacted";
          await linked.save();
        }
      }
    } else {
      contactRequest.sharedPhone = null;
      contactRequest.sharedEmail = null;
    }
    await contactRequest.save();
    await createAndEmitNotification({
      userId: contactRequest.requesterId,
      type: "contact_response",
      title: action === "Accepted" ? `Donor ${donor.fullName} Accepted Your Contact Request` : `Donor Declined Contact Request`,
      message: action === "Accepted" ? `${donor.fullName} (${donor.bloodGroup}) consented to coordinate. Their contact details are now visible in your Recipient Dashboard. Please complete clinical screening at the blood bank.` : `The donor was unable to respond to this coordination request at this time.`,
      relatedRequestId: contactRequest.bloodRequestId || null,
      relatedContactRequestId: contactRequest._id,
      socketEvent: "contact:responded",
      extraPayload: {
        contactRequestId: contactRequest._id.toString(),
        status: action
      }
    });
    res.json({
      message: action === "Accepted" ? "Contact request accepted. Your contact information has been shared with the requester." : "Contact request declined. Your contact details remain private.",
      contactRequest: {
        id: contactRequest._id.toString(),
        status: contactRequest.status,
        donorResponseNote: contactRequest.donorResponseNote,
        respondedAt: contactRequest.respondedAt
      }
    });
  } catch (err) {
    next(err);
  }
}
export {
  createContactRequest,
  listContactRequests,
  respondToContactRequest
};
