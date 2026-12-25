import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, extractApiError } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { formatDate, getPriorityTextClass, getStatusTextClass } from "../utils/bloodGroups";
import NotificationCenter from "../components/NotificationCenter";
function RecipientDashboardPage() {
  const { user, logout, updateUserLocal } = useAuth();
  const { unreadCount } = useSocket();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("requests");
  const [myRequests, setMyRequests] = useState([]);
  const [outgoingContacts, setOutgoingContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [profileForm, setProfileForm] = useState({
    fullName: user?.fullName || "",
    phone: user?.phone || "",
    city: user?.city || "",
    state: user?.state || ""
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [reqRes, contactRes] = await Promise.all([
        api.get("/requests/my-requests"),
        api.get("/contact-requests")
      ]);
      setMyRequests(reqRes.data.requests || []);
      setOutgoingContacts(contactRes.data.outgoing || []);
    } catch (err) {
      setError(extractApiError(err, "Unable to load your blood requests."));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    loadData();
  }, [loadData]);
  const handleUpdateStatus = async (requestId, status) => {
    setMessage("");
    setError("");
    try {
      const res = await api.patch(`/requests/${requestId}/status`, { status });
      setMessage(res.data.message);
      await loadData();
    } catch (err) {
      setError(extractApiError(err, "Failed to update request status."));
    }
  };
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setMessage("");
    setError("");
    try {
      const res = await api.put("/auth/profile", profileForm);
      updateUserLocal(res.data.user);
      setMessage("Account profile updated.");
    } catch (err) {
      setError(extractApiError(err, "Failed to update profile."));
    } finally {
      setSavingProfile(false);
    }
  };
  const handleLogout = async () => {
    await logout();
    navigate("/");
  };
  return <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-semibold text-[#D62828]">Recipient &amp; Coordinator Dashboard</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1E293B] mt-0.5">
            {user?.fullName}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {user?.city}, {user?.state} · Manage emergency requests and donor consent responses.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
    to="/emergency-request"
    className="px-4 py-2 text-xs font-semibold text-white bg-[#D62828] hover:bg-[#B91C1C] rounded-lg whitespace-nowrap"
  >
            Create Blood Request
          </Link>
          <Link
    to="/donors"
    className="px-4 py-2 text-xs font-semibold text-[#1E293B] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap"
  >
            Find Donors
          </Link>
        </div>
      </div>

      {message && <div role="status" className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm">
          {message}
        </div>}
      {error && <div role="alert" className="p-3.5 rounded-lg bg-[#FEE2E2] text-[#991B1B] text-sm">
          {error}
        </div>}

      {
    /* Segmented Tabs */
  }
      <div role="tablist" className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        {[
    ["requests", `My Blood Requests (${myRequests.length})`],
    ["contacts", `Donor Contact Requests (${outgoingContacts.length})`],
    ["notifications", `Notifications${unreadCount > 0 ? ` (${unreadCount})` : ""}`],
    ["profile", "Edit Profile"]
  ].map(([key, label]) => <button
    key={key}
    role="tab"
    aria-selected={activeTab === key}
    type="button"
    onClick={() => setActiveTab(key)}
    className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${activeTab === key ? "bg-white text-[#1E293B] shadow-sm" : "text-slate-600 hover:text-[#1E293B]"}`}
  >
            {label}
          </button>)}
      </div>

      {activeTab === "requests" && <div className="space-y-4">
          {loading ? <div className="bg-white border border-slate-200 rounded-xl p-8 text-sm text-slate-500">
              Loading your blood requests...
            </div> : myRequests.length === 0 ? <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
              <h2 className="text-base font-bold text-[#1E293B]">No emergency requests yet</h2>
              <p className="text-sm text-slate-600">
                Submit an emergency blood request to notify compatible available donors near your
                hospital.
              </p>
              <Link
    to="/emergency-request"
    className="inline-block px-5 py-2.5 text-sm font-semibold text-white bg-[#D62828] rounded-lg"
  >
                Create Blood Request
              </Link>
            </div> : myRequests.map((req) => <article
    key={req.id}
    className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
  >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-mono text-slate-500">{req.requestCode}</p>
                    <h2 className="text-base font-bold text-[#1E293B] mt-0.5">
                      {req.hospitalName} — {req.patientIdentifier}
                    </h2>
                    <p className="text-xs text-slate-600 mt-1">
                      <span className={getPriorityTextClass(req.priority)}>{req.priority}</span>
                      <span aria-hidden="true"> · </span>
                      <span className={getStatusTextClass(req.status)}>{req.status}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="tabular-nums">{req.unitsRequired} unit(s)</span>
                      <span aria-hidden="true"> · </span>
                      <span>Needed by {formatDate(req.requiredDate)}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="text-2xl font-extrabold font-mono text-[#D62828]">
                      {req.requiredBloodGroup}
                    </span>
                  </div>
                </div>

                <div className="text-xs text-slate-500 flex flex-wrap gap-x-4 gap-y-1">
                  <span>
                    {req.hospitalAddress}, {req.hospitalCity}, {req.hospitalState} ({req.pinCode})
                  </span>
                  <span className="tabular-nums">
                    {req.notifiedDonorCount} compatible donor(s) alerted
                  </span>
                </div>

                {
    /* Donor Responses */
  }
                {req.donorResponses && req.donorResponses.length > 0 && <div className="pt-3 border-t border-slate-100 space-y-2">
                    <p className="text-xs font-semibold text-[#1E293B]">Donor Contact Responses</p>
                    {req.donorResponses.map((resp) => <div
    key={resp.id}
    className="p-3 rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
  >
                        <div>
                          <span className="font-semibold text-[#1E293B]">
                            {resp.donor?.fullName || "Donor"} ({resp.donor?.bloodGroup})
                          </span>
                          <span aria-hidden="true"> · </span>
                          <span className={getStatusTextClass(resp.status)}>{resp.status}</span>
                          {resp.status === "Accepted" && <p className="text-emerald-800 font-medium mt-1">
                              Shared Contact: {resp.sharedPhone} · {resp.sharedEmail}
                            </p>}
                        </div>
                        {resp.donorResponseNote && <span className="text-slate-500">{resp.donorResponseNote}</span>}
                      </div>)}
                  </div>}

                {!["Fulfilled", "Cancelled", "Expired"].includes(req.status) && <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-2">
                    <button
    type="button"
    onClick={() => handleUpdateStatus(req.id, "Fulfilled")}
    className="px-3.5 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg"
  >
                      Confirm Fulfilled at Blood Bank
                    </button>
                    <button
    type="button"
    onClick={() => handleUpdateStatus(req.id, "Cancelled")}
    className="px-3.5 py-1.5 text-xs font-semibold text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg"
  >
                      Cancel Request
                    </button>
                  </div>}
              </article>)}
        </div>}

      {activeTab === "contacts" && <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="text-base font-bold text-[#1E293B]">Outgoing Donor Contact Requests</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Donor phone and email appear automatically once the donor explicitly accepts.
            </p>
          </div>
          {outgoingContacts.length === 0 ? <div className="p-8 text-center text-sm text-slate-500">
              You have not sent any direct donor contact requests yet.
            </div> : <div className="divide-y divide-slate-100">
              {outgoingContacts.map((cr) => <div key={cr.id} className="p-5 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-[#1E293B]">
                        {cr.donor?.fullName || "Donor"} ({cr.donor?.bloodGroup})
                      </p>
                      <p className="text-xs text-slate-500">
                        {cr.donor?.city}, {cr.donor?.state}
                        {cr.hospitalName ? ` \xB7 ${cr.hospitalName}` : ""}
                      </p>
                    </div>
                    <span className={`text-xs ${getStatusTextClass(cr.status)}`}>{cr.status}</span>
                  </div>
                  <p className="text-xs text-slate-600">{cr.message}</p>
                  {cr.status === "Accepted" && cr.sharedPhone && <p className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                      Consent Granted — Phone: {cr.sharedPhone} · Email: {cr.sharedEmail}
                    </p>}
                </div>)}
            </div>}
        </div>}

      {activeTab === "notifications" && <NotificationCenter />}

      {activeTab === "profile" && <form
    onSubmit={handleSaveProfile}
    className="bg-white border border-slate-200 rounded-xl p-6 max-w-xl space-y-4"
  >
          <h2 className="text-base font-bold text-[#1E293B]">Edit Account Profile</h2>
          <div>
            <label htmlFor="rp-name" className="block text-xs font-semibold text-slate-700 mb-1">
              Full name
            </label>
            <input
    id="rp-name"
    type="text"
    required
    value={profileForm.fullName}
    onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
  />
          </div>
          <div>
            <label htmlFor="rp-phone" className="block text-xs font-semibold text-slate-700 mb-1">
              Phone number
            </label>
            <input
    id="rp-phone"
    type="tel"
    required
    value={profileForm.phone}
    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
  />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="rp-city" className="block text-xs font-semibold text-slate-700 mb-1">
                City
              </label>
              <input
    id="rp-city"
    type="text"
    value={profileForm.city}
    onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
  />
            </div>
            <div>
              <label htmlFor="rp-state" className="block text-xs font-semibold text-slate-700 mb-1">
                State
              </label>
              <input
    id="rp-state"
    type="text"
    value={profileForm.state}
    onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })}
    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
  />
            </div>
          </div>
          <button
    type="submit"
    disabled={savingProfile}
    className="px-5 py-2.5 text-sm font-semibold text-white bg-[#D62828] hover:bg-[#B91C1C] rounded-lg"
  >
            {savingProfile ? "Saving..." : "Save Changes"}
          </button>
        </form>}
    </div>;
}
export {
  RecipientDashboardPage as default
};
