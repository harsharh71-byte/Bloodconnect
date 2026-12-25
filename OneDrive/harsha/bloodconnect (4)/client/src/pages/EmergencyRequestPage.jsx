import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { api, extractApiError } from "../services/api";
import {
  BLOOD_GROUPS,
  CLINICAL_NOTICE,
  formatDate,
  getPriorityTextClass,
  getStatusTextClass
} from "../utils/bloodGroups";
function EmergencyRequestPage() {
  const { user, getDashboardPath } = useAuth();
  const defaultTomorrow = new Date(Date.now() + 24 * 60 * 60 * 1e3).toISOString().slice(0, 10);
  const [form, setForm] = useState({
    patientIdentifier: "",
    requiredBloodGroup: "O+",
    unitsRequired: "2",
    hospitalName: "",
    hospitalCity: user?.city || "",
    hospitalState: user?.state || "",
    hospitalAddress: "",
    pinCode: "",
    requiredDate: defaultTomorrow,
    priority: "Urgent",
    contactPersonName: user?.fullName || "",
    contactPhone: user?.phone || "",
    additionalInfo: ""
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdResult, setCreatedResult] = useState(null);
  const [activeRequests, setActiveRequests] = useState([]);
  const [listLoading, setListLoading] = useState(true);
  const [filterGroup, setFilterGroup] = useState("");
  const loadActiveRequests = useCallback(async () => {
    setListLoading(true);
    try {
      const params = {};
      if (filterGroup) params.bloodGroup = filterGroup;
      const res = await api.get("/requests", { params });
      setActiveRequests(res.data.requests || []);
    } catch {
    } finally {
      setListLoading(false);
    }
  }, [filterGroup]);
  useEffect(() => {
    loadActiveRequests();
  }, [loadActiveRequests]);
  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        hospitalCity: prev.hospitalCity || user.city,
        hospitalState: prev.hospitalState || user.state,
        contactPersonName: prev.contactPersonName || user.fullName,
        contactPhone: prev.contactPhone || user.phone
      }));
    }
  }, [user]);
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setCreatedResult(null);
    if (!form.patientIdentifier.trim() || !form.hospitalName.trim() || !form.hospitalCity.trim() || !form.hospitalAddress.trim() || !form.pinCode.trim() || !form.contactPersonName.trim() || !form.contactPhone.trim()) {
      setError("Please complete all required emergency request fields.");
      return;
    }
    const units = Number(form.unitsRequired);
    if (Number.isNaN(units) || units < 1 || units > 20) {
      setError("Units required must be between 1 and 20.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post("/requests", {
        ...form,
        unitsRequired: units
      });
      setCreatedResult(res.data);
      setForm((prev) => ({
        ...prev,
        patientIdentifier: "",
        hospitalName: "",
        hospitalAddress: "",
        pinCode: "",
        additionalInfo: ""
      }));
      loadActiveRequests();
    } catch (err) {
      setError(extractApiError(err, "Failed to submit emergency blood request."));
    } finally {
      setSubmitting(false);
    }
  };
  return <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      <div className="space-y-2 max-w-3xl">
        <p className="text-sm font-semibold text-[#D62828]">Emergency Coordination Desk</p>
        <h1 className="text-3xl font-bold tracking-tight text-[#1E293B]">
          Emergency Blood Request
        </h1>
        <p className="text-sm sm:text-base text-slate-600">
          Submit a tracked blood request for a hospital case. BloodConnect generates a unique
          request ID and immediately notifies only medically compatible, available, consenting donors
          in the hospital&apos;s region.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {
    /* Left: Request Submission Form */
  }
        <div className="lg:col-span-7">
          {!user ? <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-4">
              <div className="flex items-center gap-2 text-[#D62828] font-semibold text-sm">
                <AlertCircle className="w-5 h-5" />
                Sign in required to submit an emergency blood request
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Emergency requests require an authenticated account so hospital coordinators and
                families can track live status updates, receive donor acceptances, and cancel or
                update requests securely.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
    to="/login"
    state={{ from: "/emergency-request" }}
    className="px-5 py-2.5 text-sm font-semibold text-white bg-[#D62828] hover:bg-[#B91C1C] rounded-lg"
  >
                  Sign In (or Demo Recipient)
                </Link>
                <Link
    to="/register"
    className="px-5 py-2.5 text-sm font-semibold text-[#1E293B] border border-slate-300 rounded-lg"
  >
                  Create Account
                </Link>
              </div>
            </div> : <form
    onSubmit={handleSubmit}
    noValidate
    className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5"
  >
              <h2 className="text-lg font-bold text-[#1E293B]">New Emergency Request Form</h2>

              {error && <div role="alert" className="p-3.5 rounded-lg bg-[#FEE2E2] text-[#991B1B] text-sm font-medium">
                  {error}
                </div>}

              {createdResult && <div
    role="status"
    className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-2"
  >
                  <div className="flex items-center gap-2 font-bold text-sm">
                    <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                    Request {createdResult.request.requestCode} Submitted
                  </div>
                  <p className="text-xs leading-relaxed">{createdResult.message}</p>
                  <div className="pt-1 flex flex-wrap gap-3 text-xs">
                    <Link
    to={getDashboardPath()}
    className="font-semibold text-[#D62828] hover:underline"
  >
                      Track in Dashboard
                    </Link>
                    <Link
    to="/donors"
    className="font-semibold text-[#1E293B] hover:underline"
  >
                      Browse Matching Donors
                    </Link>
                  </div>
                </div>}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="er-patient" className="block text-sm font-medium text-[#1E293B] mb-1">
                    Patient name or case identifier
                  </label>
                  <input
    id="er-patient"
    type="text"
    required
    value={form.patientIdentifier}
    onChange={(e) => setForm({ ...form, patientIdentifier: e.target.value })}
    placeholder="e.g., Ward 3A — Case #904"
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="er-group" className="block text-sm font-medium text-[#1E293B] mb-1">
                      Blood group
                    </label>
                    <select
    id="er-group"
    value={form.requiredBloodGroup}
    onChange={(e) => setForm({ ...form, requiredBloodGroup: e.target.value })}
    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#D62828]"
  >
                      {BLOOD_GROUPS.map((g) => <option key={g} value={g}>
                          {g}
                        </option>)}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="er-units" className="block text-sm font-medium text-[#1E293B] mb-1">
                      Units needed
                    </label>
                    <input
    id="er-units"
    type="number"
    min={1}
    max={20}
    required
    value={form.unitsRequired}
    onChange={(e) => setForm({ ...form, unitsRequired: e.target.value })}
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="er-hospital" className="block text-sm font-medium text-[#1E293B] mb-1">
                    Hospital name
                  </label>
                  <input
    id="er-hospital"
    type="text"
    required
    value={form.hospitalName}
    onChange={(e) => setForm({ ...form, hospitalName: e.target.value })}
    placeholder="City General Medical Center"
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
                </div>

                <div>
                  <label htmlFor="er-priority" className="block text-sm font-medium text-[#1E293B] mb-1">
                    Emergency priority
                  </label>
                  <select
    id="er-priority"
    value={form.priority}
    onChange={(e) => setForm({ ...form, priority: e.target.value })}
    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#D62828]"
  >
                    <option value="Critical">Critical (Immediate / Trauma)</option>
                    <option value="Urgent">Urgent (Within 24–48 hours)</option>
                    <option value="Standard">Standard (Scheduled procedure)</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="er-address" className="block text-sm font-medium text-[#1E293B] mb-1">
                  Hospital address / blood bank wing
                </label>
                <input
    id="er-address"
    type="text"
    required
    value={form.hospitalAddress}
    onChange={(e) => setForm({ ...form, hospitalAddress: e.target.value })}
    placeholder="55 Fruit Street, Blood Bank Reception"
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="er-city" className="block text-sm font-medium text-[#1E293B] mb-1">
                    Hospital city
                  </label>
                  <input
    id="er-city"
    type="text"
    required
    value={form.hospitalCity}
    onChange={(e) => setForm({ ...form, hospitalCity: e.target.value })}
    placeholder="Boston"
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
                </div>
                <div>
                  <label htmlFor="er-state" className="block text-sm font-medium text-[#1E293B] mb-1">
                    State
                  </label>
                  <input
    id="er-state"
    type="text"
    required
    value={form.hospitalState}
    onChange={(e) => setForm({ ...form, hospitalState: e.target.value })}
    placeholder="Massachusetts"
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
                </div>
                <div>
                  <label htmlFor="er-pin" className="block text-sm font-medium text-[#1E293B] mb-1">
                    PIN / Postal code
                  </label>
                  <input
    id="er-pin"
    type="text"
    required
    value={form.pinCode}
    onChange={(e) => setForm({ ...form, pinCode: e.target.value })}
    placeholder="02114"
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="er-date" className="block text-sm font-medium text-[#1E293B] mb-1">
                    Required date
                  </label>
                  <input
    id="er-date"
    type="date"
    required
    value={form.requiredDate}
    onChange={(e) => setForm({ ...form, requiredDate: e.target.value })}
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
                </div>
                <div>
                  <label htmlFor="er-contact" className="block text-sm font-medium text-[#1E293B] mb-1">
                    Contact person
                  </label>
                  <input
    id="er-contact"
    type="text"
    required
    value={form.contactPersonName}
    onChange={(e) => setForm({ ...form, contactPersonName: e.target.value })}
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
                </div>
                <div>
                  <label htmlFor="er-phone" className="block text-sm font-medium text-[#1E293B] mb-1">
                    Contact phone
                  </label>
                  <input
    id="er-phone"
    type="tel"
    required
    value={form.contactPhone}
    onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
                </div>
              </div>

              <div>
                <label htmlFor="er-notes" className="block text-sm font-medium text-[#1E293B] mb-1">
                  Additional information (optional)
                </label>
                <textarea
    id="er-notes"
    rows={3}
    value={form.additionalInfo}
    onChange={(e) => setForm({ ...form, additionalInfo: e.target.value })}
    placeholder="Blood bank hours, department desk instructions, or requisition reference"
    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
              </div>

              <p className="text-xs text-slate-500">{CLINICAL_NOTICE}</p>

              <button
    type="submit"
    disabled={submitting}
    className="w-full sm:w-auto px-6 py-3 text-sm font-semibold text-white bg-[#D62828] hover:bg-[#B91C1C] disabled:opacity-60 rounded-lg transition-colors"
  >
                {submitting ? "Submitting & Alerting Matching Donors..." : "Submit Emergency Request"}
              </button>
            </form>}
        </div>

        {
    /* Right: Active Requests Live Feed */
  }
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-[#1E293B]">Active Requests</h2>
            <select
    aria-label="Filter active requests by blood group"
    value={filterGroup}
    onChange={(e) => setFilterGroup(e.target.value)}
    className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
  >
              <option value="">All blood groups</option>
              {BLOOD_GROUPS.map((g) => <option key={g} value={g}>
                  {g}
                </option>)}
            </select>
          </div>

          {listLoading ? <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
              Loading active blood requests...
            </div> : activeRequests.length === 0 ? <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
              No active emergency requests match this filter right now.
            </div> : <div className="space-y-3" data-testid="active-requests-list">
              {activeRequests.map((req) => <article
    key={req.id}
    className="bg-white border border-slate-200 rounded-xl p-4 space-y-2"
  >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-mono text-slate-500">{req.requestCode}</p>
                      <h3 className="text-sm font-bold text-[#1E293B] mt-0.5">
                        {req.hospitalName}
                      </h3>
                    </div>
                    <span className="text-lg font-extrabold font-mono text-[#D62828] tabular-nums">
                      {req.requiredBloodGroup}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600">
                    <span className={getPriorityTextClass(req.priority)}>{req.priority}</span>
                    <span aria-hidden="true"> · </span>
                    <span className={getStatusTextClass(req.status)}>{req.status}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="tabular-nums">{req.unitsRequired} unit(s)</span>
                  </p>

                  <p className="text-xs text-slate-500">
                    {req.hospitalCity}, {req.hospitalState} · Needed by {formatDate(req.requiredDate)}
                  </p>

                  <p className="text-xs text-slate-500 tabular-nums">
                    {req.notifiedDonorCount} compatible local donor(s) alerted
                    {req.isDemoData ? " \xB7 Sample case" : ""}
                  </p>
                </article>)}
            </div>}
        </div>
      </div>
    </div>;
}
export {
  EmergencyRequestPage as default
};
