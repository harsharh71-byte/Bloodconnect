import { useSocket } from "../context/SocketContext";
import { formatDateTime } from "../utils/bloodGroups";
function NotificationCenter() {
  const { notifications, unreadCount, connected, markAsRead, markAllAsRead } = useSocket();
  return <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#1E293B]">Notification Center</h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {unreadCount} unread · Real-time alerts {connected ? "connected" : "reconnecting"}
          </p>
        </div>
        {unreadCount > 0 && <button
    type="button"
    onClick={markAllAsRead}
    className="text-xs font-semibold text-[#D62828] hover:underline"
  >
            Mark all as read
          </button>}
      </div>

      {notifications.length === 0 ? <div className="p-8 text-center text-sm text-slate-500">
          No notifications yet. Matching alerts and status updates will appear here.
        </div> : <ul className="divide-y divide-slate-100">
          {notifications.map((n) => <li
    key={n.id}
    className={`px-5 py-4 flex items-start justify-between gap-4 ${n.isRead ? "bg-white" : "bg-[#FEE2E2]/25"}`}
  >
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#1E293B]">{n.title}</p>
                <p className="text-xs text-slate-600 leading-relaxed">{n.message}</p>
                <p className="text-xs text-slate-400 tabular-nums">{formatDateTime(n.createdAt)}</p>
              </div>
              {!n.isRead && <button
    type="button"
    onClick={() => markAsRead(n.id)}
    className="text-xs font-semibold text-[#D62828] hover:underline shrink-0"
  >
                  Mark read
                </button>}
            </li>)}
        </ul>}
    </div>;
}
export {
  NotificationCenter as default
};
