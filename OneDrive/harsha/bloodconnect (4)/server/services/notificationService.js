import { Notification } from "../models/Notification.js";
import { emitToUser } from "../sockets/socketHandler.js";
async function createAndEmitNotification(params) {
  const notification = await Notification.create({
    userId: params.userId,
    type: params.type,
    title: params.title,
    message: params.message,
    relatedRequestId: params.relatedRequestId || null,
    relatedContactRequestId: params.relatedContactRequestId || null
  });
  const userIdStr = params.userId.toString();
  const serialized = {
    _id: notification._id.toString(),
    type: notification.type,
    title: notification.title,
    message: notification.message,
    relatedRequestId: notification.relatedRequestId?.toString() || null,
    relatedContactRequestId: notification.relatedContactRequestId?.toString() || null,
    isRead: notification.isRead,
    createdAt: notification.createdAt,
    ...params.extraPayload || {}
  };
  emitToUser(userIdStr, "notification:new", serialized);
  if (params.socketEvent) {
    emitToUser(userIdStr, params.socketEvent, serialized);
  }
  return notification;
}
export {
  createAndEmitNotification
};
