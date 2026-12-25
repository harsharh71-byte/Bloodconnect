import { Notification } from "../models/Notification.js";
import { HttpError } from "../middleware/errorHandler.js";
import { isValidObjectId } from "../middleware/sanitize.js";
async function listNotifications(req, res, next) {
  try {
    if (!req.user) throw new HttpError(401, "Authentication required.");
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(40).lean(),
      Notification.countDocuments({ userId: req.user._id, isRead: false })
    ]);
    res.json({
      notifications: notifications.map((n) => ({
        id: n._id.toString(),
        type: n.type,
        title: n.title,
        message: n.message,
        relatedRequestId: n.relatedRequestId?.toString() || null,
        relatedContactRequestId: n.relatedContactRequestId?.toString() || null,
        isRead: n.isRead,
        createdAt: n.createdAt
      })),
      unreadCount
    });
  } catch (err) {
    next(err);
  }
}
async function markNotificationRead(req, res, next) {
  try {
    if (!req.user) throw new HttpError(401, "Authentication required.");
    const id = String(req.params.id);
    if (!isValidObjectId(id)) throw new HttpError(400, "Invalid notification ID.");
    const notification = await Notification.findOneAndUpdate(
      { _id: id, userId: req.user._id },
      { isRead: true },
      { new: true }
    );
    if (!notification) {
      throw new HttpError(404, "Notification not found.");
    }
    res.json({
      message: "Notification marked as read.",
      notification: {
        id: notification._id.toString(),
        isRead: notification.isRead
      }
    });
  } catch (err) {
    next(err);
  }
}
async function markAllNotificationsRead(req, res, next) {
  try {
    if (!req.user) throw new HttpError(401, "Authentication required.");
    await Notification.updateMany({ userId: req.user._id, isRead: false }, { isRead: true });
    res.json({ message: "All notifications marked as read." });
  } catch (err) {
    next(err);
  }
}
export {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead
};
