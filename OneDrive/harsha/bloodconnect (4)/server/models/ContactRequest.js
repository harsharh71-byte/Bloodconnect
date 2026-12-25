import mongoose, { Schema } from "mongoose";
const CONTACT_STATUSES = ["Pending", "Accepted", "Declined", "Cancelled"];
const contactRequestSchema = new Schema(
  {
    requesterId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    donorId: { type: Schema.Types.ObjectId, ref: "Donor", required: true, index: true },
    donorUserId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    bloodRequestId: { type: Schema.Types.ObjectId, ref: "BloodRequest", default: null },
    message: { type: String, required: true, trim: true, maxlength: 600 },
    hospitalName: { type: String, trim: true, maxlength: 160 },
    requiredBloodGroup: { type: String, trim: true, maxlength: 8 },
    status: {
      type: String,
      enum: CONTACT_STATUSES,
      default: "Pending",
      index: true
    },
    donorResponseNote: { type: String, trim: true, maxlength: 400 },
    // Populated strictly after explicit donor acceptance
    sharedPhone: { type: String, default: null },
    sharedEmail: { type: String, default: null },
    respondedAt: { type: Date, default: null },
    isDemoData: { type: Boolean, default: false }
  },
  { timestamps: true }
);
const ContactRequest = mongoose.models.ContactRequest || mongoose.model("ContactRequest", contactRequestSchema);
export {
  CONTACT_STATUSES,
  ContactRequest
};
