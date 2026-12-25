import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, extractApiError } from "../services/api";
function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const [token, setToken] = useState(searchParams.get("token") || "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!token.trim()) {
      setError("Reset token is required.");
      return;
    }
    if (password.length < 8) {
      setError("New password must be at least 8 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post("/auth/reset-password", { token: token.trim(), password });
      setSuccess(res.data.message);
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(extractApiError(err, "Unable to reset password."));
    } finally {
      setSubmitting(false);
    }
  };
  return <div className="max-w-lg mx-auto px-4 sm:px-6 py-14">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold text-[#1E293B]">Set a new password</h1>
          <p className="text-sm text-slate-600">
            Enter your password reset token and choose a new password.
          </p>
        </div>

        {error && <div role="alert" className="p-3.5 rounded-lg bg-[#FEE2E2] text-[#991B1B] text-sm">
            {error}
          </div>}

        {success && <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm space-y-2">
            <p>{success}</p>
            <Link to="/login" className="inline-block font-semibold text-[#D62828] hover:underline">
              Proceed to Sign In
            </Link>
          </div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="rp-token" className="block text-sm font-medium text-[#1E293B] mb-1">
              Reset token
            </label>
            <input
    id="rp-token"
    type="text"
    required
    value={token}
    onChange={(e) => setToken(e.target.value)}
    className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
          </div>

          <div>
            <label htmlFor="rp-pass" className="block text-sm font-medium text-[#1E293B] mb-1">
              New password
            </label>
            <input
    id="rp-pass"
    type="password"
    required
    minLength={8}
    value={password}
    onChange={(e) => setPassword(e.target.value)}
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
          </div>

          <div>
            <label htmlFor="rp-confirm" className="block text-sm font-medium text-[#1E293B] mb-1">
              Confirm new password
            </label>
            <input
    id="rp-confirm"
    type="password"
    required
    minLength={8}
    value={confirmPassword}
    onChange={(e) => setConfirmPassword(e.target.value)}
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
          </div>

          <button
    type="submit"
    disabled={submitting}
    className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#D62828] hover:bg-[#B91C1C] disabled:opacity-60 rounded-lg"
  >
            {submitting ? "Updating password..." : "Update Password"}
          </button>
        </form>
      </div>
    </div>;
}
export {
  ResetPasswordPage as default
};
