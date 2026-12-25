import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { api, extractApiError } from "../services/api";
import { BLOOD_GROUPS, CLINICAL_NOTICE } from "../utils/bloodGroups";
function DonorRegisterPage() {
  const { user, hasDonorProfile, setHasDonorProfile } = useAuth();
  const [form, setForm] = useState({
    fullName: user?.fullName || "",
    age: "28",
    gender: "prefer-not-to-say",
    bloodGroup: "O+",
    phone: user?.phone || "",
    email: user?.email || "",
    city: user?.city || "",
    state: user?.state || "",
    pinCode: "",
    approximateLocation: "",
    lastDonationDate: "",
    shareLastDonationDate: true,
    isAvailable: true,
    consentToContact: false
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        fullName: prev.fullName || user.fullName,
        phone: prev.phone || user.phone,
        email: prev.email || user.email,
        city: prev.city || user.city,
        state: prev.state || user.state
      }));
    }
  }, [user]);
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    const ageNum = Number(form.age);
    if (!form.fullName.trim() || !form.phone.trim() || !form.email.trim()) {
      setError("Full name, phone number, and email address are required.");
      return;
    }
    if (Number.isNaN(ageNum) || ageNum < 18 || ageNum > 75) {
      setError("Donor age must be between 18 and 75 years.");
      return;
    }
    if (!form.city.trim() || !form.state.trim() || !form.pinCode.trim() || !form.approximateLocation.trim()) {
      setError("Please provide your city, state, PIN code, and approximate neighborhood area.");
      return;
    }
    if (!form.consentToContact) {
      setError("Please confirm your consent to receive coordination contact requests.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post("/donors/register", {
        ...form,
        age: ageNum,
        lastDonationDate: form.lastDonationDate || null
      });
      setHasDonorProfile(true);
      setSuccessMsg(res.data.message);
    } catch (err) {
      setError(extractApiError(err, "Failed to register donor profile."));
    } finally {
      setSubmitting(false);
    }
  };
  return <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="space-y-2 mb-8">
        <p className="text-sm font-semibold text-[#D62828]">Voluntary Donor Registry</p>
        <h1 className="text-3xl font-bold tracking-tight text-[#1E293B]">
          Register as a Blood Donor
        </h1>
        <p className="text-sm sm:text-base text-slate-600 max-w-2xl">
          Create your privacy-protected donor profile so compatible emergency requests in your city
          can notify you in real time. Your phone number and exact address are never exposed publicly.
        </p>
      </div>

      {!user ? <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-4">
          <h2 className="text-lg font-bold text-[#1E293B]">Sign in required to create a donor profile</h2>
          <p className="text-sm text-slate-600 max-w-xl">
            To protect donor privacy and let you toggle availability or respond to consent requests
            later, donor profiles are linked to your authenticated BloodConnect account.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
    to="/register"
    className="px-5 py-2.5 text-sm font-semibold text-white bg-[#D62828] hover:bg-[#B91C1C] rounded-lg"
  >
              Create Account
            </Link>
            <Link
    to="/login"
    className="px-5 py-2.5 text-sm font-semibold text-[#1E293B] border border-slate-300 hover:bg-slate-50 rounded-lg"
  >
              Sign In
            </Link>
          </div>
        </div> : hasDonorProfile && !successMsg ? <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-4">
          <div className="flex items-center gap-2 text-emerald-700 font-semibold text-sm">
            <CheckCircle2 className="w-5 h-5" />
            You already have an active donor profile
          </div>
          <p className="text-sm text-slate-600">
            Duplicate donor profiles are prevented automatically. Manage your blood group,
            availability toggle, donation history, and contact requests in your Donor Dashboard.
          </p>
          <Link
    to="/dashboard/donor"
    className="inline-block px-5 py-2.5 text-sm font-semibold text-white bg-[#D62828] hover:bg-[#B91C1C] rounded-lg"
  >
            Go to Donor Dashboard
          </Link>
        </div> : successMsg ? <div className="bg-white border border-emerald-200 rounded-2xl p-8 space-y-4">
          <div className="flex items-center gap-2 text-emerald-700 font-bold text-lg">
            <CheckCircle2 className="w-6 h-6" />
            Donor Profile Registered
          </div>
          <p className="text-sm text-slate-700">{successMsg}</p>
          <p className="text-xs text-slate-500">{CLINICAL_NOTICE}</p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
    to="/dashboard/donor"
    className="px-5 py-2.5 text-sm font-semibold text-white bg-[#D62828] hover:bg-[#B91C1C] rounded-lg"
  >
              Open Donor Dashboard
            </Link>
            <Link
    to="/donors"
    className="px-5 py-2.5 text-sm font-semibold text-[#1E293B] border border-slate-300 rounded-lg"
  >
              View Public Donor Directory
            </Link>
          </div>
        </div> : <form
    onSubmit={handleSubmit}
    noValidate
    className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6"
  >
          {error && <div role="alert" className="p-3.5 rounded-lg bg-[#FEE2E2] text-[#991B1B] text-sm font-medium">
              {error}
            </div>}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="dr-name" className="block text-sm font-medium text-[#1E293B] mb-1">
                Full name
              </label>
              <input
    id="dr-name"
    type="text"
    required
    value={form.fullName}
    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="dr-age" className="block text-sm font-medium text-[#1E293B] mb-1">
                  Age
                </label>
                <input
    id="dr-age"
    type="number"
    min={18}
    max={75}
    required
    value={form.age}
    onChange={(e) => setForm({ ...form, age: e.target.value })}
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
              </div>

              <div>
                <label htmlFor="dr-gender" className="block text-sm font-medium text-[#1E293B] mb-1">
                  Gender (optional)
                </label>
                <select
    id="dr-gender"
    value={form.gender}
    onChange={(e) => setForm({ ...form, gender: e.target.value })}
    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#D62828]"
  >
                  <option value="prefer-not-to-say">Prefer not to say</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="non-binary">Non-binary</option>
                </select>
              </div>
            </div>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-[#1E293B]">Blood group</legend>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              {BLOOD_GROUPS.map((group) => <button
    key={group}
    type="button"
    onClick={() => setForm({ ...form, bloodGroup: group })}
    className={`py-2 text-sm font-semibold rounded-lg border transition-colors tabular-nums ${form.bloodGroup === group ? "bg-[#D62828] text-white border-[#D62828]" : "bg-white text-[#1E293B] border-slate-200 hover:border-slate-400"}`}
  >
                  {group}
                </button>)}
            </div>
          </fieldset>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="dr-phone" className="block text-sm font-medium text-[#1E293B] mb-1">
                Phone number (kept private)
              </label>
              <input
    id="dr-phone"
    type="tel"
    required
    value={form.phone}
    onChange={(e) => setForm({ ...form, phone: e.target.value })}
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
            </div>

            <div>
              <label htmlFor="dr-email" className="block text-sm font-medium text-[#1E293B] mb-1">
                Email address (kept private)
              </label>
              <input
    id="dr-email"
    type="email"
    required
    value={form.email}
    onChange={(e) => setForm({ ...form, email: e.target.value })}
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="dr-city" className="block text-sm font-medium text-[#1E293B] mb-1">
                City
              </label>
              <input
    id="dr-city"
    type="text"
    required
    value={form.city}
    onChange={(e) => setForm({ ...form, city: e.target.value })}
    placeholder="Boston"
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
            </div>
            <div>
              <label htmlFor="dr-state" className="block text-sm font-medium text-[#1E293B] mb-1">
                State
              </label>
              <input
    id="dr-state"
    type="text"
    required
    value={form.state}
    onChange={(e) => setForm({ ...form, state: e.target.value })}
    placeholder="Massachusetts"
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
            </div>
            <div>
              <label htmlFor="dr-pin" className="block text-sm font-medium text-[#1E293B] mb-1">
                PIN / Postal code
              </label>
              <input
    id="dr-pin"
    type="text"
    required
    value={form.pinCode}
    onChange={(e) => setForm({ ...form, pinCode: e.target.value })}
    placeholder="02114"
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="dr-area" className="block text-sm font-medium text-[#1E293B] mb-1">
                Approximate neighborhood / area (no street number)
              </label>
              <input
    id="dr-area"
    type="text"
    required
    value={form.approximateLocation}
    onChange={(e) => setForm({ ...form, approximateLocation: e.target.value })}
    placeholder="e.g., Back Bay / Medical District"
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
            </div>
            <div>
              <label htmlFor="dr-last" className="block text-sm font-medium text-[#1E293B] mb-1">
                Last blood donation date (optional)
              </label>
              <input
    id="dr-last"
    type="date"
    value={form.lastDonationDate}
    onChange={(e) => setForm({ ...form, lastDonationDate: e.target.value })}
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-100">
            <label className="flex items-start gap-3 text-sm text-slate-700 cursor-pointer">
              <input
    type="checkbox"
    checked={form.isAvailable}
    onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })}
    className="mt-1 rounded border-slate-300 text-[#D62828] focus:ring-[#D62828]"
  />
              <span>List me as currently available for emergency coordination searches</span>
            </label>

            <label className="flex items-start gap-3 text-sm text-slate-700 cursor-pointer">
              <input
    type="checkbox"
    checked={form.shareLastDonationDate}
    onChange={(e) => setForm({ ...form, shareLastDonationDate: e.target.checked })}
    className="mt-1 rounded border-slate-300 text-[#D62828] focus:ring-[#D62828]"
  />
              <span>Share my last donation date on public search cards (optional)</span>
            </label>

            <label className="flex items-start gap-3 text-sm text-[#1E293B] font-medium cursor-pointer">
              <input
    type="checkbox"
    required
    checked={form.consentToContact}
    onChange={(e) => setForm({ ...form, consentToContact: e.target.checked })}
    className="mt-1 rounded border-slate-300 text-[#D62828] focus:ring-[#D62828]"
  />
              <span>
                I consent to receive emergency blood coordination contact requests through
                BloodConnect. I understand my phone and email remain hidden unless I explicitly
                accept a request, and final eligibility is confirmed by medical staff.
              </span>
            </label>
          </div>

          <div className="flex items-start gap-2.5 text-xs text-slate-500 bg-[#F8FAFC] p-3.5 rounded-lg border border-slate-200">
            <ShieldCheck className="w-4 h-4 text-[#D62828] shrink-0 mt-0.5" />
            <span>{CLINICAL_NOTICE}</span>
          </div>

          <button
    type="submit"
    disabled={submitting}
    className="px-6 py-3 text-sm font-semibold text-white bg-[#D62828] hover:bg-[#B91C1C] disabled:opacity-60 rounded-lg transition-colors"
  >
            {submitting ? "Saving donor profile..." : "Complete Donor Registration"}
          </button>
        </form>}
    </div>;
}
export {
  DonorRegisterPage as default
};
