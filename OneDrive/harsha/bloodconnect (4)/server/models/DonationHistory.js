import mongoose, { Schema } from "mongoose";
import { BLOOD_GROUPS } from "../utils/bloodCompatibility.js";
const donationHistorySchema = new Schema(
  {
    donorId: { type: Schema.Types.ObjectId, ref: "Donor", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    bloodRequestId: { type: Schema.Types.ObjectId, ref: "BloodRequest", default: null },
    bloodGroup: { type: String, enum: BLOOD_GROUPS, required: true },
    unitsDonated: { type: Number, required: true, min: 1, max: 3, default: 1 },
    bloodBankOrHospital: { type: String, required: true, trim: true, maxlength: 160 },
    city: { type: String, required: true, trim: true, maxlength: 80 },
    donationDate: { type: Date, required: true, index: true },
    notes: { type: String, trim: true, maxlength: 400 },
    verifiedByBloodBank: { type: Boolean, default: false },
    isDemoData: { type: Boolean, default: false }
  },
  { timestamps: true }
);
const DonationHistory = mongoose.models.DonationHistory || mongoose.model("DonationHistory", donationHistorySchema);
export {
  DonationHistory
};
