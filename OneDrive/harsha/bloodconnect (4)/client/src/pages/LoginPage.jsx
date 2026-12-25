import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { api, extractApiError } from "../services/api";
import { useAuth } from "../context/AuthContext";
function LoginPage() {
  const { login, demoLogin, bootstrapAdmin, getDashboardPath } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = location.state?.from;
  const [mode, setMode] = useState("login");
  const [adminSetupRequired, setAdminSetupRequired] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [adminForm, setAdminForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    city: "Boston",
    state: "Massachusetts",
    password: ""
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    api.get("/auth/bootstrap-status").then((res) => {
      setAdminSetupRequired(Boolean(res.data.adminSetupRequired));
    }).catch(() => {
    });
  }, []);
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Please enter both your email address and password.");
      return;
    }
    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      navigate(fromPath || getDashboardPath(user.role), { replace: true });
    } catch (err) {
      setError(extractApiError(err, "Unable to sign in. Check your credentials."));
    } finally {
      setSubmitting(false);
    }
  };
  const handleDemoLogin = async (role) => {
    setError("");
    setSubmitting(true);
    try {
      const user = await demoLogin(role);
      navigate(getDashboardPath(user.role), { replace: true });
    } catch (err) {
      setError(extractApiError(err, "Demo login unavailable."));
    } finally {
      setSubmitting(false);
    }
  };
  const handleAdminSetup = async (e) => {
    e.preventDefault();
    setError("");
    if (adminForm.password.length < 8) {
      setError("Administrator password must be at least 8 characters long.");
      return;
    }
    setSubmitting(true);
    try {
      const admin = await bootstrapAdmin(adminForm);
      navigate(getDashboardPath(admin.role), { replace: true });
    } catch (err) {
      setError(extractApiError(err, "Failed to create initial administrator account."));
    } finally {
      setSubmitting(false);
    }
  };
  return <div className="max-w-xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold text-[#1E293B]">Sign in to BloodConnect</h1>
          <p className="text-sm text-slate-600">
            Access your donor profile, emergency requests, real-time notifications, or coordination
            dashboard.
          </p>
        </div>

        {adminSetupRequired && <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
    type="button"
    onClick={() => {
      setMode("login");
      setError("");
    }}
    className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors ${mode === "login" ? "bg-white text-[#1E293B] shadow-sm" : "text-slate-600 hover:text-[#1E293B]"}`}
  >
              Member Sign In
            </button>
            <button
    type="button"
    onClick={() => {
      setMode("admin-setup");
      setError("");
    }}
    className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors ${mode === "admin-setup" ? "bg-white text-[#D62828] shadow-sm" : "text-slate-600 hover:text-[#1E293B]"}`}
  >
              First-Run Admin Setup
            </button>
          </div>}

        {error && <div
    role="alert"
    className="p-3.5 rounded-lg bg-[#FEE2E2] text-[#991B1B] text-sm font-medium"
  >
            {error}
          </div>}

        {mode === "login" ? <>
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label htmlFor="login-email" className="block text-sm font-medium text-[#1E293B] mb-1">
                  Email address
                </label>
                <input
    id="login-email"
    type="email"
    required
    value={email}
    onChange={(e) => setEmail(e.target.value)}
    placeholder="you@example.com"
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D62828]/20 focus:border-[#D62828]"
  />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="login-password" className="block text-sm font-medium text-[#1E293B]">
                    Password
                  </label>
                  <Link
    to="/forgot-password"
    className="text-xs font-semibold text-[#D62828] hover:underline"
  >
                    Forgot password?
                  </Link>
                </div>
                <input
    id="login-password"
    type="password"
    required
    value={password}
    onChange={(e) => setPassword(e.target.value)}
    placeholder="Enter your password"
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D62828]/20 focus:border-[#D62828]"
  />
              </div>

              <button
    type="submit"
    disabled={submitting}
    className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#D62828] hover:bg-[#B91C1C] disabled:opacity-60 rounded-lg transition-colors"
  >
                {submitting ? "Signing in..." : "Sign In"}
              </button>
            </form>

            {
    /* Clearly labelled demonstration accounts */
  }
            <div className="pt-5 border-t border-slate-200 space-y-3">
              <div>
                <p className="text-xs font-semibold text-[#1E293B]">
                  Quick Demonstration Access (Sample Accounts)
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Explore live dashboards using seeded demonstration profiles.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
    type="button"
    disabled={submitting}
    onClick={() => handleDemoLogin("donor")}
    className="px-4 py-2.5 text-xs font-semibold text-[#1E293B] bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors text-left"
  >
                  Sign in as Demo Donor
                  <span className="block font-normal text-slate-500 mt-0.5">
                    Maya Lin · O- · Boston
                  </span>
                </button>
                <button
    type="button"
    disabled={submitting}
    onClick={() => handleDemoLogin("recipient")}
    className="px-4 py-2.5 text-xs font-semibold text-[#1E293B] bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors text-left"
  >
                  Sign in as Demo Recipient
                  <span className="block font-normal text-slate-500 mt-0.5">
                    Dr. Elena Vance · Boston
                  </span>
                </button>
              </div>
            </div>

            <p className="text-sm text-center text-slate-600 pt-2">
              New to BloodConnect?{" "}
              <Link to="/register" className="font-semibold text-[#D62828] hover:underline">
                Create an account
              </Link>
            </p>
          </> : <form onSubmit={handleAdminSetup} className="space-y-4">
            <p className="text-xs text-slate-600 bg-[#F8FAFC] border border-slate-200 rounded-lg p-3 leading-relaxed">
              No administrator account is configured yet. Complete this one-time form to establish
              the primary administrator with a secure bcrypt-hashed password. Once claimed, this
              setup form locks automatically.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="admin-name" className="block text-sm font-medium text-[#1E293B] mb-1">
                  Full name
                </label>
                <input
    id="admin-name"
    type="text"
    required
    value={adminForm.fullName}
    onChange={(e) => setAdminForm({ ...adminForm, fullName: e.target.value })}
    placeholder="Coordinator Name"
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
              </div>
              <div>
                <label htmlFor="admin-phone" className="block text-sm font-medium text-[#1E293B] mb-1">
                  Phone number
                </label>
                <input
    id="admin-phone"
    type="tel"
    required
    value={adminForm.phone}
    onChange={(e) => setAdminForm({ ...adminForm, phone: e.target.value })}
    placeholder="+1 (617) 555-0100"
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
              </div>
            </div>

            <div>
              <label htmlFor="admin-email" className="block text-sm font-medium text-[#1E293B] mb-1">
                Administrator email
              </label>
              <input
    id="admin-email"
    type="email"
    required
    value={adminForm.email}
    onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })}
    placeholder="admin@hospital.org"
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="admin-city" className="block text-sm font-medium text-[#1E293B] mb-1">
                  City
                </label>
                <input
    id="admin-city"
    type="text"
    required
    value={adminForm.city}
    onChange={(e) => setAdminForm({ ...adminForm, city: e.target.value })}
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
              </div>
              <div>
                <label htmlFor="admin-state" className="block text-sm font-medium text-[#1E293B] mb-1">
                  State
                </label>
                <input
    id="admin-state"
    type="text"
    required
    value={adminForm.state}
    onChange={(e) => setAdminForm({ ...adminForm, state: e.target.value })}
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
              </div>
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-sm font-medium text-[#1E293B] mb-1">
                Admin password (minimum 8 characters)
              </label>
              <input
    id="admin-password"
    type="password"
    required
    minLength={8}
    value={adminForm.password}
    onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })}
    placeholder="Choose a strong password"
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
            </div>

            <button
    type="submit"
    disabled={submitting}
    className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#D62828] hover:bg-[#B91C1C] disabled:opacity-60 rounded-lg transition-colors"
  >
              {submitting ? "Creating Administrator..." : "Claim Administrator Account"}
            </button>
          </form>}
      </div>
    </div>;
}
export {
  LoginPage as default
};
