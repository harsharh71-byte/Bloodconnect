import mongoose, { Schema } from "mongoose";
const userSchema = new Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true
    },
    phone: { type: String, required: true, trim: true, maxlength: 30 },
    passwordHash: { type: String, required: true, select: false },
    city: { type: String, required: true, trim: true, maxlength: 80, index: true },
    state: { type: String, required: true, trim: true, maxlength: 80, index: true },
    role: {
      type: String,
      enum: ["donor", "recipient", "admin"],
      default: "donor",
      index: true
    },
    status: {
      type: String,
      enum: ["active", "suspended"],
      default: "active",
      index: true
    },
    avatarUrl: { type: String, trim: true },
    isDemoData: { type: Boolean, default: false },
    resetPasswordTokenHash: { type: String, select: false },
    resetPasswordExpiresAt: { type: Date, select: false }
  },
  { timestamps: true }
);
const User = mongoose.models.User || mongoose.model("User", userSchema);
export {
  User
};
