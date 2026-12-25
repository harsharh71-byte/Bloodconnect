import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
function Navbar() {
  const { user, logout, getDashboardPath } = useAuth();
  const { unreadCount, latestAlert, dismissLatestAlert } = useSocket();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate("/");
  };
  const navLinkClass = ({ isActive }) => `text-sm font-medium whitespace-nowrap shrink-0 transition-colors pb-0.5 ${isActive ? "text-[#D62828] border-b-2 border-[#D62828]" : "text-slate-600 hover:text-[#1E293B]"}`;
  return <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {
    /* Zone 1: Clean single-line brand wordmark */
  }
          <Link
    to="/"
    className="text-xl font-extrabold tracking-tight text-[#1E293B] whitespace-nowrap shrink-0"
  >
            Blood<span className="text-[#D62828]">Connect</span>
          </Link>

          {
    /* Zone 2: 4 concise single-line nav links */
  }
          <nav
    aria-label="Primary navigation"
    className="hidden md:flex items-center gap-7"
  >
            <NavLink to="/donors" className={navLinkClass}>
              Find Donors
            </NavLink>
            <NavLink to="/emergency-request" className={navLinkClass}>
              Emergency Request
            </NavLink>
            <NavLink to="/donor-register" className={navLinkClass}>
              Become a Donor
            </NavLink>
            <NavLink
    to={user ? getDashboardPath() : "/register"}
    className={navLinkClass}
  >
              {user ? unreadCount > 0 ? `Dashboard (${unreadCount})` : "Dashboard" : "Create Account"}
            </NavLink>
          </nav>

          {
    /* Zone 3: 1 primary action */
  }
          <div className="hidden md:flex items-center shrink-0">
            {user ? <button
    type="button"
    onClick={handleLogout}
    className="px-4 py-2 text-sm font-semibold text-[#1E293B] border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
  >
                Sign Out
              </button> : <Link
    to="/login"
    className="px-4 py-2 text-sm font-semibold text-white bg-[#D62828] hover:bg-[#B91C1C] rounded-lg transition-colors whitespace-nowrap shrink-0"
  >
                Sign In
              </Link>}
          </div>

          {
    /* Mobile menu toggle */
  }
          <button
    type="button"
    aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
    aria-expanded={mobileOpen}
    onClick={() => setMobileOpen((v) => !v)}
    className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100"
  >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {
    /* Mobile navigation drawer */
  }
        {mobileOpen && <nav
    aria-label="Mobile navigation"
    className="md:hidden bg-white border-t border-slate-200 px-4 py-4 space-y-2"
  >
            <Link
    to="/donors"
    onClick={() => setMobileOpen(false)}
    className="block py-2.5 text-sm font-medium text-slate-700 hover:text-[#D62828]"
  >
              Find Donors
            </Link>
            <Link
    to="/emergency-request"
    onClick={() => setMobileOpen(false)}
    className="block py-2.5 text-sm font-medium text-slate-700 hover:text-[#D62828]"
  >
              Emergency Request
            </Link>
            <Link
    to="/donor-register"
    onClick={() => setMobileOpen(false)}
    className="block py-2.5 text-sm font-medium text-slate-700 hover:text-[#D62828]"
  >
              Become a Donor
            </Link>
            {user ? <>
                <Link
    to={getDashboardPath()}
    onClick={() => setMobileOpen(false)}
    className="block py-2.5 text-sm font-semibold text-[#D62828]"
  >
                  Dashboard {unreadCount > 0 ? `(${unreadCount} unread)` : ""}
                </Link>
                <button
    type="button"
    onClick={handleLogout}
    className="w-full text-left py-2.5 text-sm font-medium text-slate-700"
  >
                  Sign Out ({user.fullName})
                </button>
              </> : <div className="pt-2 flex gap-3">
                <Link
    to="/login"
    onClick={() => setMobileOpen(false)}
    className="flex-1 text-center py-2.5 text-sm font-semibold text-white bg-[#D62828] rounded-lg"
  >
                  Sign In
                </Link>
                <Link
    to="/register"
    onClick={() => setMobileOpen(false)}
    className="flex-1 text-center py-2.5 text-sm font-semibold text-[#1E293B] border border-slate-300 rounded-lg"
  >
                  Register
                </Link>
              </div>}
          </nav>}
      </header>

      {
    /* Live real-time alert toast when a Socket.IO notification arrives */
  }
      {latestAlert && <div
    role="status"
    aria-live="polite"
    className="fixed bottom-5 right-5 z-50 max-w-md bg-white border border-slate-200 shadow-lg rounded-xl p-4"
  >
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#D62828]">Live Coordination Alert</p>
              <p className="text-sm font-bold text-[#1E293B]">{latestAlert.title}</p>
              <p className="text-xs text-slate-600 leading-relaxed">{latestAlert.message}</p>
            </div>
            <button
    type="button"
    onClick={dismissLatestAlert}
    aria-label="Dismiss notification"
    className="text-slate-400 hover:text-slate-700 p-1"
  >
              <X className="w-4 h-4" />
            </button>
          </div>
          {user && <div className="mt-3 pt-2 border-t border-slate-100 flex justify-end">
              <Link
    to={getDashboardPath()}
    onClick={dismissLatestAlert}
    className="text-xs font-semibold text-[#D62828] hover:underline"
  >
                Open Dashboard
              </Link>
            </div>}
        </div>}
    </>;
}
export {
  Navbar as default
};
