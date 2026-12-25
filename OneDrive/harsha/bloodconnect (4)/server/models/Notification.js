import mongoose, { Schema } from "mongoose";
const notificationSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: {
      type: String,
      enum: [
        "emergency_match",
        "contact_request",
        "contact_response",
        "request_status",
        "donor_verified",
        "system"
      ],
      required: true
    },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    message: { type: String, required: true, trim: true, maxlength: 600 },
    relatedRequestId: { type: Schema.Types.ObjectId, ref: "BloodRequest", default: null },
    relatedContactRequestId: {
      type: Schema.Types.ObjectId,
      ref: "ContactRequest",
      default: null
    },
    isRead: { type: Boolean, default: false, index: true }
  },
  { timestamps: true }
);
notificationSchema.index({ userId: 1, createdAt: -1 });
const Notification = mongoose.models.Notification || mongoose.model("Notification", notificationSchema);
export {
  Notification
};
