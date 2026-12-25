import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { extractApiError } from "../services/api";
function RegisterPage() {
  const { register, getDashboardPath } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    city: "",
    state: "",
    role: "donor",
    password: "",
    confirmPassword: ""
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.fullName.trim() || !form.email.trim() || !form.phone.trim() || !form.city.trim() || !form.state.trim()) {
      setError("Please complete all required registration fields.");
      return;
    }
    if (form.password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError("Password and confirmation do not match.");
      return;
    }
    setSubmitting(true);
    try {
      const user = await register(form);
      if (user.role === "donor") {
        navigate("/donor-register", { replace: true });
      } else {
        navigate(getDashboardPath(user.role), { replace: true });
      }
    } catch (err) {
      setError(extractApiError(err, "Registration failed. Please verify your details."));
    } finally {
      setSubmitting(false);
    }
  };
  return <div className="max-w-xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold text-[#1E293B]">Create a BloodConnect account</h1>
          <p className="text-sm text-slate-600">
            Join as a voluntary blood donor or as a patient / hospital coordinator submitting
            requests.
          </p>
        </div>

        {error && <div
    role="alert"
    className="p-3.5 rounded-lg bg-[#FEE2E2] text-[#991B1B] text-sm font-medium"
  >
            {error}
          </div>}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-[#1E293B]">Account role</legend>
            <div className="grid grid-cols-2 gap-3">
              <button
    type="button"
    onClick={() => setForm({ ...form, role: "donor" })}
    className={`p-3 rounded-lg border text-left transition-colors ${form.role === "donor" ? "border-[#D62828] bg-[#FEE2E2]/40 text-[#1E293B]" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"}`}
  >
                <span className="block text-sm font-semibold">Blood Donor</span>
                <span className="block text-xs text-slate-500 mt-0.5">
                  Receive compatible alerts
                </span>
              </button>
              <button
    type="button"
    onClick={() => setForm({ ...form, role: "recipient" })}
    className={`p-3 rounded-lg border text-left transition-colors ${form.role === "recipient" ? "border-[#D62828] bg-[#FEE2E2]/40 text-[#1E293B]" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"}`}
  >
                <span className="block text-sm font-semibold">Recipient / Coordinator</span>
                <span className="block text-xs text-slate-500 mt-0.5">
                  Submit &amp; track blood requests
                </span>
              </button>
            </div>
          </fieldset>

          <div>
            <label htmlFor="reg-name" className="block text-sm font-medium text-[#1E293B] mb-1">
              Full name
            </label>
            <input
    id="reg-name"
    type="text"
    required
    value={form.fullName}
    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
    placeholder="Alex Jordan"
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-email" className="block text-sm font-medium text-[#1E293B] mb-1">
                Email address
              </label>
              <input
    id="reg-email"
    type="email"
    required
    value={form.email}
    onChange={(e) => setForm({ ...form, email: e.target.value })}
    placeholder="alex@example.com"
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
            </div>

            <div>
              <label htmlFor="reg-phone" className="block text-sm font-medium text-[#1E293B] mb-1">
                Phone number
              </label>
              <input
    id="reg-phone"
    type="tel"
    required
    value={form.phone}
    onChange={(e) => setForm({ ...form, phone: e.target.value })}
    placeholder="+1 (617) 555-0190"
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-city" className="block text-sm font-medium text-[#1E293B] mb-1">
                City
              </label>
              <input
    id="reg-city"
    type="text"
    required
    value={form.city}
    onChange={(e) => setForm({ ...form, city: e.target.value })}
    placeholder="Boston"
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
            </div>

            <div>
              <label htmlFor="reg-state" className="block text-sm font-medium text-[#1E293B] mb-1">
                State
              </label>
              <input
    id="reg-state"
    type="text"
    required
    value={form.state}
    onChange={(e) => setForm({ ...form, state: e.target.value })}
    placeholder="Massachusetts"
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-password" className="block text-sm font-medium text-[#1E293B] mb-1">
                Password
              </label>
              <input
    id="reg-password"
    type="password"
    required
    minLength={8}
    value={form.password}
    onChange={(e) => setForm({ ...form, password: e.target.value })}
    placeholder="Minimum 8 characters"
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
            </div>

            <div>
              <label
    htmlFor="reg-confirm"
    className="block text-sm font-medium text-[#1E293B] mb-1"
  >
                Confirm password
              </label>
              <input
    id="reg-confirm"
    type="password"
    required
    minLength={8}
    value={form.confirmPassword}
    onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
    placeholder="Repeat password"
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
            </div>
          </div>

          <button
    type="submit"
    disabled={submitting}
    className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#D62828] hover:bg-[#B91C1C] disabled:opacity-60 rounded-lg transition-colors"
  >
            {submitting ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="text-sm text-center text-slate-600">
          Already registered?{" "}
          <Link to="/login" className="font-semibold text-[#D62828] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>;
}
export {
  RegisterPage as default
};
