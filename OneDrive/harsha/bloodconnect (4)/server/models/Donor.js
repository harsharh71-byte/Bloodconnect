import mongoose, { Schema } from "mongoose";
import { BLOOD_GROUPS } from "../utils/bloodCompatibility.js";
const donorSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true
    },
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    age: { type: Number, required: true, min: 18, max: 75 },
    gender: {
      type: String,
      enum: ["male", "female", "non-binary", "prefer-not-to-say"],
      default: "prefer-not-to-say"
    },
    bloodGroup: {
      type: String,
      enum: BLOOD_GROUPS,
      required: true,
      index: true
    },
    phone: { type: String, required: true, trim: true, maxlength: 30 },
    email: { type: String, required: true, lowercase: true, trim: true },
    city: { type: String, required: true, trim: true, maxlength: 80, index: true },
    state: { type: String, required: true, trim: true, maxlength: 80, index: true },
    pinCode: { type: String, required: true, trim: true, maxlength: 16, index: true },
    approximateLocation: { type: String, required: true, trim: true, maxlength: 200 },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    lastDonationDate: { type: Date, default: null },
    shareLastDonationDate: { type: Boolean, default: true },
    isAvailable: { type: Boolean, default: true, index: true },
    consentToContact: { type: Boolean, required: true },
    isVerified: { type: Boolean, default: false, index: true },
    verifiedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    verifiedAt: { type: Date, default: null },
    avatarUrl: { type: String, trim: true },
    isDemoData: { type: Boolean, default: false }
  },
  { timestamps: true }
);
donorSchema.index({ bloodGroup: 1, city: 1, isAvailable: 1 });
donorSchema.index({ state: 1, pinCode: 1 });
const Donor = mongoose.models.Donor || mongoose.model("Donor", donorSchema);
export {
  Donor
};
