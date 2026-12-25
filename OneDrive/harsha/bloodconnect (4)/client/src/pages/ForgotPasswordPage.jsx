import { useState } from "react";
import { Link } from "react-router-dom";
import { api, extractApiError } from "../services/api";
function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setResult(null);
    if (!email.trim()) {
      setError("Please enter your account email address.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post("/auth/forgot-password", { email: email.trim() });
      setResult(res.data);
    } catch (err) {
      setError(extractApiError(err, "Unable to process password reset request."));
    } finally {
      setSubmitting(false);
    }
  };
  return <div className="max-w-lg mx-auto px-4 sm:px-6 py-14">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold text-[#1E293B]">Reset your password</h1>
          <p className="text-sm text-slate-600">
            Enter your registered email address to request a time-limited password reset token.
          </p>
        </div>

        {error && <div role="alert" className="p-3.5 rounded-lg bg-[#FEE2E2] text-[#991B1B] text-sm">
            {error}
          </div>}

        {result && <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm space-y-2">
            <p>{result.message}</p>
            {result.previewResetToken && <div className="pt-1">
                <p className="text-xs text-emerald-800">Local development reset token:</p>
                <p className="font-mono text-xs break-all bg-white p-2 rounded border border-emerald-200 mt-1">
                  {result.previewResetToken}
                </p>
                <Link
    to={`/reset-password?token=${encodeURIComponent(result.previewResetToken)}`}
    className="inline-block mt-2 text-xs font-semibold text-[#D62828] hover:underline"
  >
                  Continue to Reset Password
                </Link>
              </div>}
          </div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="fp-email" className="block text-sm font-medium text-[#1E293B] mb-1">
              Email address
            </label>
            <input
    id="fp-email"
    type="email"
    required
    value={email}
    onChange={(e) => setEmail(e.target.value)}
    placeholder="you@example.com"
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
          </div>
          <button
    type="submit"
    disabled={submitting}
    className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#D62828] hover:bg-[#B91C1C] disabled:opacity-60 rounded-lg"
  >
            {submitting ? "Generating reset link..." : "Request Reset Instructions"}
          </button>
        </form>

        <p className="text-sm text-center text-slate-600">
          Remembered your password?{" "}
          <Link to="/login" className="font-semibold text-[#D62828] hover:underline">
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>;
}
export {
  ForgotPasswordPage as default
};
