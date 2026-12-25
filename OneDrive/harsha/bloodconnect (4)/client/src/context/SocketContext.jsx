import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { useAuth } from "./AuthContext";
import { api } from "../services/api";
const SocketContext = createContext(null);
function SocketProvider({ children }) {
  const { user, token } = useAuth();
  const [connected, setConnected] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [latestAlert, setLatestAlert] = useState(null);
  const socketRef = useRef(null);
  const refreshNotifications = useCallback(async () => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    try {
      const res = await api.get("/notifications");
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch {
    }
  }, [user]);
  useEffect(() => {
    if (!user || !token) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setConnected(false);
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    refreshNotifications();
    const socket = io(window.location.origin, {
      auth: { token },
      withCredentials: true,
      reconnectionAttempts: 5
    });
    socketRef.current = socket;
    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));
    socket.on("notification:new", (payload) => {
      const incoming = {
        id: String(payload._id || payload.id || Date.now()),
        type: String(payload.type || "system"),
        title: String(payload.title || "New Alert"),
        message: String(payload.message || ""),
        relatedRequestId: payload.relatedRequestId || null,
        relatedContactRequestId: payload.relatedContactRequestId || null,
        isRead: false,
        createdAt: String(payload.createdAt || (/* @__PURE__ */ new Date()).toISOString())
      };
      setNotifications((prev) => {
        if (prev.some((n) => n.id === incoming.id)) return prev;
        return [incoming, ...prev];
      });
      setUnreadCount((c) => c + 1);
      setLatestAlert(incoming);
    });
    return () => {
      socket.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, [user, token, refreshNotifications]);
  const markAsRead = useCallback(async (id) => {
    await api.patch(`/notifications/${id}/read`);
    setNotifications(
      (prev) => prev.map((n) => n.id === id ? { ...n, isRead: true } : n)
    );
    setUnreadCount((c) => Math.max(0, c - 1));
  }, []);
  const markAllAsRead = useCallback(async () => {
    await api.patch("/notifications/read-all");
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  }, []);
  const dismissLatestAlert = useCallback(() => setLatestAlert(null), []);
  return <SocketContext.Provider
    value={{
      connected,
      notifications,
      unreadCount,
      latestAlert,
      dismissLatestAlert,
      refreshNotifications,
      markAsRead,
      markAllAsRead
    }}
  >
      {children}
    </SocketContext.Provider>;
}
function useSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error("useSocket must be used inside SocketProvider");
  return ctx;
}
export {
  SocketProvider,
  useSocket
};
