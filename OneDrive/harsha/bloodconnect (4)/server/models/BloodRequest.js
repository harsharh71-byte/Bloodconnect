import mongoose, { Schema } from "mongoose";
import { BLOOD_GROUPS } from "../utils/bloodCompatibility.js";
const REQUEST_STATUSES = [
  "Pending",
  "Verified",
  "Donor Contacted",
  "Fulfilled",
  "Cancelled",
  "Expired"
];
const PRIORITY_LEVELS = ["Critical", "Urgent", "Standard"];
const bloodRequestSchema = new Schema(
  {
    requestCode: { type: String, required: true, unique: true, index: true },
    requesterId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    patientIdentifier: { type: String, required: true, trim: true, maxlength: 120 },
    requiredBloodGroup: {
      type: String,
      enum: BLOOD_GROUPS,
      required: true,
      index: true
    },
    unitsRequired: { type: Number, required: true, min: 1, max: 20 },
    hospitalName: { type: String, required: true, trim: true, maxlength: 160 },
    hospitalCity: { type: String, required: true, trim: true, maxlength: 80, index: true },
    hospitalState: { type: String, required: true, trim: true, maxlength: 80 },
    hospitalAddress: { type: String, required: true, trim: true, maxlength: 240 },
    pinCode: { type: String, required: true, trim: true, maxlength: 16, index: true },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    requiredDate: { type: Date, required: true, index: true },
    priority: {
      type: String,
      enum: PRIORITY_LEVELS,
      default: "Urgent",
      index: true
    },
    contactPersonName: { type: String, required: true, trim: true, maxlength: 120 },
    contactPhone: { type: String, required: true, trim: true, maxlength: 30 },
    additionalInfo: { type: String, trim: true, maxlength: 800 },
    status: {
      type: String,
      enum: REQUEST_STATUSES,
      default: "Pending",
      index: true
    },
    verifiedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    verifiedAt: { type: Date, default: null },
    notifiedDonorCount: { type: Number, default: 0 },
    isDemoData: { type: Boolean, default: false }
  },
  { timestamps: true }
);
bloodRequestSchema.index({ requiredBloodGroup: 1, hospitalCity: 1, status: 1 });
const BloodRequest = mongoose.models.BloodRequest || mongoose.model("BloodRequest", bloodRequestSchema);
export {
  BloodRequest,
  PRIORITY_LEVELS,
  REQUEST_STATUSES
};
