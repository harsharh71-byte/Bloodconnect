import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, extractApiError } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import {
  BLOOD_GROUPS,
  CLINICAL_NOTICE,
  formatDate,
  getPriorityTextClass,
  getStatusTextClass
} from "../utils/bloodGroups";
import NotificationCenter from "../components/NotificationCenter";
function DonorDashboardPage() {
  const { user, logout, setHasDonorProfile } = useAuth();
  const { unreadCount, refreshNotifications } = useSocket();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview");
  const [donor, setDonor] = useState(null);
  const [donations, setDonations] = useState([]);
  const [matchingRequests, setMatchingRequests] = useState([]);
  const [incomingContacts, setIncomingContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [togglingAvail, setTogglingAvail] = useState(false);
  const [profileForm, setProfileForm] = useState({
    fullName: "",
    age: "",
    bloodGroup: "O+",
    phone: "",
    city: "",
    state: "",
    pinCode: "",
    approximateLocation: "",
    lastDonationDate: "",
    shareLastDonationDate: true,
    consentToContact: true
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [donationForm, setDonationForm] = useState({
    bloodBankOrHospital: "",
    city: "",
    donationDate: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
    unitsDonated: "1",
    notes: ""
  });
  const [loggingDonation, setLoggingDonation] = useState(false);
  const loadDonorData = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");
    try {
      const [profileRes, matchRes, contactRes] = await Promise.all([
        api.get("/donors/my-profile"),
        api.get("/requests/matching-for-me"),
        api.get("/contact-requests")
      ]);
      const d = profileRes.data.donor || null;
      setDonor(d);
      setHasDonorProfile(Boolean(d));
      setDonations(profileRes.data.donations || []);
      setMatchingRequests(matchRes.data.requests || []);
      setIncomingContacts(contactRes.data.incoming || []);
      if (d) {
        setProfileForm({
          fullName: d.fullName,
          age: String(d.age),
          bloodGroup: d.bloodGroup,
          phone: d.phone,
          city: d.city,
          state: d.state,
          pinCode: d.pinCode,
          approximateLocation: d.approximateLocation,
          lastDonationDate: d.lastDonationDate ? d.lastDonationDate.slice(0, 10) : "",
          shareLastDonationDate: d.shareLastDonationDate,
          consentToContact: d.consentToContact
        });
        setDonationForm((prev) => ({ ...prev, city: prev.city || d.city }));
      }
    } catch (err) {
      setErrorMessage(extractApiError(err, "Failed to load donor dashboard data."));
    } finally {
      setLoading(false);
    }
  }, [setHasDonorProfile]);
  useEffect(() => {
    loadDonorData();
  }, [loadDonorData]);
  const handleToggleAvailability = async () => {
    if (!donor) return;
    setTogglingAvail(true);
    setStatusMessage("");
    setErrorMessage("");
    try {
      const next = !donor.isAvailable;
      const res = await api.patch("/donors/availability", { isAvailable: next });
      setDonor(res.data.donor);
      setStatusMessage(res.data.message);
    } catch (err) {
      setErrorMessage(extractApiError(err, "Could not update availability."));
    } finally {
      setTogglingAvail(false);
    }
  };
  const handleRespondContact = async (contactId, status) => {
    setStatusMessage("");
    setErrorMessage("");
    try {
      const res = await api.patch(`/contact-requests/${contactId}/respond`, {
        status,
        responseNote: status === "Accepted" ? "Available to coordinate with the hospital blood bank for screening." : "Unable to assist at this time."
      });
      setStatusMessage(res.data.message);
      await loadDonorData();
      await refreshNotifications();
    } catch (err) {
      setErrorMessage(extractApiError(err, "Could not submit response."));
    }
  };
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setStatusMessage("");
    setErrorMessage("");
    try {
      const res = await api.put("/donors/profile", {
        ...profileForm,
        age: Number(profileForm.age),
        lastDonationDate: profileForm.lastDonationDate || null
      });
      setDonor(res.data.donor);
      setStatusMessage(res.data.message);
    } catch (err) {
      setErrorMessage(extractApiError(err, "Failed to update donor profile."));
    } finally {
      setSavingProfile(false);
    }
  };
  const handleLogDonation = async (e) => {
    e.preventDefault();
    if (!donationForm.bloodBankOrHospital.trim()) {
      setErrorMessage("Please enter the blood bank or hospital name.");
      return;
    }
    setLoggingDonation(true);
    setStatusMessage("");
    setErrorMessage("");
    try {
      const res = await api.post("/donors/donations", {
        ...donationForm,
        unitsDonated: Number(donationForm.unitsDonated) || 1
      });
      setDonor(res.data.donor);
      setStatusMessage(res.data.message);
      setDonationForm((prev) => ({ ...prev, bloodBankOrHospital: "", notes: "" }));
      await loadDonorData();
    } catch (err) {
      setErrorMessage(extractApiError(err, "Could not record donation history."));
    } finally {
      setLoggingDonation(false);
    }
  };
  const handleLogout = async () => {
    await logout();
    navigate("/");
  };
  if (loading) {
    return <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 text-sm text-slate-500">
        Loading your donor dashboard...
      </div>;
  }
  return <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {
    /* Header Bar */
  }
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-semibold text-[#D62828]">Donor Dashboard</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1E293B] mt-0.5">
            Welcome back, {user?.fullName}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {donor ? `${donor.bloodGroup} \xB7 ${donor.city}, ${donor.state} \xB7 ${donor.isVerified ? "Verified donor profile" : "Pending coordinator verification"}` : "Complete your donor profile to receive compatible emergency alerts."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {donor && <button
    type="button"
    disabled={togglingAvail}
    onClick={handleToggleAvailability}
    data-testid="availability-toggle"
    className={`px-4 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${donor.isAvailable ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100" : "bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200"}`}
  >
              {togglingAvail ? "Updating..." : donor.isAvailable ? "Status: Available (Pause)" : "Status: Unavailable (Mark Available)"}
            </button>}
        </div>
      </div>

      {statusMessage && <div role="status" className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm">
          {statusMessage}
        </div>}
      {errorMessage && <div role="alert" className="p-3.5 rounded-lg bg-[#FEE2E2] text-[#991B1B] text-sm">
          {errorMessage}
        </div>}

      {!donor ? <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-4">
          <h2 className="text-lg font-bold text-[#1E293B]">Finish setting up your Donor Profile</h2>
          <p className="text-sm text-slate-600 max-w-xl">
            Your user account is active, but you have not registered a blood group and location
            profile yet.
          </p>
          <Link
    to="/donor-register"
    className="inline-block px-5 py-2.5 text-sm font-semibold text-white bg-[#D62828] hover:bg-[#B91C1C] rounded-lg"
  >
            Register Donor Profile
          </Link>
        </div> : <>
          {
    /* Summary KPI Row */
  }
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Blood Group</p>
              <p className="text-2xl font-extrabold font-mono text-[#D62828] mt-1">
                {donor.bloodGroup}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {donor.isAvailable ? "Visible in compatible searches" : "Hidden from searches"}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Contact Requests</p>
              <p className="text-2xl font-extrabold text-[#1E293B] tabular-nums mt-1">
                {incomingContacts.length}
              </p>
              <p className="text-xs text-slate-500 mt-1 tabular-nums">
                {incomingContacts.filter((c) => c.status === "Pending").length} awaiting response
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Compatible Open Cases</p>
              <p className="text-2xl font-extrabold text-[#1E293B] tabular-nums mt-1">
                {matchingRequests.length}
              </p>
              <p className="text-xs text-slate-500 mt-1">Matched to your blood group</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Recorded Donations</p>
              <p className="text-2xl font-extrabold text-[#1E293B] tabular-nums mt-1">
                {donations.length}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Last: {formatDate(donor.lastDonationDate)}
              </p>
            </div>
          </div>

          {
    /* Segmented Navigation Tabs */
  }
          <div role="tablist" className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg w-fit">
            {[
    ["overview", "Requests & Contacts"],
    ["history", "Donation History"],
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

          {activeTab === "overview" && <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {
    /* Consent Contact Requests */
  }
              <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100">
                  <h2 className="text-base font-bold text-[#1E293B]">
                    Consent-Based Contact Requests
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Your phone and email stay hidden until you click Accept.
                  </p>
                </div>

                {incomingContacts.length === 0 ? <div className="p-6 text-sm text-slate-500">
                    No incoming contact requests yet.
                  </div> : <div className="divide-y divide-slate-100">
                    {incomingContacts.map((cr) => <div key={cr.id} className="p-5 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-sm font-bold text-[#1E293B]">
                              {cr.requester?.fullName || "Hospital Coordinator"}
                            </p>
                            <p className="text-xs text-slate-500">
                              {cr.hospitalName || cr.bloodRequest?.hospitalName || "Coordination request"}
                              {cr.bloodRequest?.requestCode ? ` \xB7 ${cr.bloodRequest.requestCode}` : ""}
                            </p>
                          </div>
                          <span className={`text-xs ${getStatusTextClass(cr.status)}`}>
                            {cr.status}
                          </span>
                        </div>

                        <p className="text-xs text-slate-700 leading-relaxed">{cr.message}</p>

                        {cr.status === "Pending" && <div className="flex flex-wrap gap-2 pt-1">
                            <button
    type="button"
    onClick={() => handleRespondContact(cr.id, "Accepted")}
    className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#D62828] hover:bg-[#B91C1C] rounded-lg"
  >
                              Accept &amp; Share Contact
                            </button>
                            <button
    type="button"
    onClick={() => handleRespondContact(cr.id, "Declined")}
    className="px-3.5 py-1.5 text-xs font-semibold text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg"
  >
                              Decline
                            </button>
                          </div>}
                      </div>)}
                  </div>}
              </section>

              {
    /* Incoming Compatible Blood Requests */
  }
              <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100">
                  <h2 className="text-base font-bold text-[#1E293B]">
                    Compatible Emergency Requests
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Open hospital cases medically compatible with your {donor.bloodGroup} blood
                    group.
                  </p>
                </div>

                {matchingRequests.length === 0 ? <div className="p-6 text-sm text-slate-500">
                    No compatible open emergency requests right now.
                  </div> : <div className="divide-y divide-slate-100">
                    {matchingRequests.map((req) => <div key={req.id} className="p-5 space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-mono text-slate-500">{req.requestCode}</p>
                            <h3 className="text-sm font-bold text-[#1E293B]">
                              {req.hospitalName} ({req.hospitalCity})
                            </h3>
                          </div>
                          <span className="text-base font-extrabold font-mono text-[#D62828]">
                            {req.requiredBloodGroup}
                          </span>
                        </div>

                        <p className="text-xs text-slate-600">
                          <span className={getPriorityTextClass(req.priority)}>{req.priority}</span>
                          <span aria-hidden="true"> · </span>
                          <span className={getStatusTextClass(req.status)}>{req.status}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{req.unitsRequired} unit(s)</span>
                          {req.distanceKm !== null && req.distanceKm !== void 0 && <>
                              <span aria-hidden="true"> · </span>
                              <span className="tabular-nums">{req.distanceKm} km away</span>
                            </>}
                        </p>

                        <p className="text-xs text-slate-500">
                          Contact: {req.contactPersonName}
                          {req.contactPhone ? ` \xB7 ${req.contactPhone}` : ""} · Needed by{" "}
                          {formatDate(req.requiredDate)}
                        </p>
                      </div>)}
                  </div>}
              </section>
            </div>}

          {activeTab === "history" && <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100">
                  <h2 className="text-base font-bold text-[#1E293B]">Donation History</h2>
                </div>
                {donations.length === 0 ? <div className="p-6 text-sm text-slate-500">No donations logged yet.</div> : <div className="divide-y divide-slate-100">
                    {donations.map((item) => <div key={item._id} className="p-5 flex items-start justify-between gap-4">
                        <div className="space-y-1">
                          <p className="text-sm font-bold text-[#1E293B]">
                            {item.bloodBankOrHospital}
                          </p>
                          <p className="text-xs text-slate-600">
                            {item.city} · {item.unitsDonated} unit(s) · {formatDate(item.donationDate)}
                          </p>
                          {item.notes && <p className="text-xs text-slate-500">{item.notes}</p>}
                        </div>
                        <span className="text-xs font-semibold text-slate-600 whitespace-nowrap">
                          {item.verifiedByBloodBank ? "Verified" : "Self-logged"}
                        </span>
                      </div>)}
                  </div>}
              </div>

              <form
    onSubmit={handleLogDonation}
    className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4"
  >
                <h2 className="text-base font-bold text-[#1E293B]">Log a Completed Donation</h2>
                <div>
                  <label htmlFor="dh-bank" className="block text-xs font-semibold text-slate-700 mb-1">
                    Blood bank or hospital name
                  </label>
                  <input
    id="dh-bank"
    type="text"
    required
    value={donationForm.bloodBankOrHospital}
    onChange={(e) => setDonationForm({ ...donationForm, bloodBankOrHospital: e.target.value })}
    placeholder="Harborview General Blood Bank"
    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="dh-date" className="block text-xs font-semibold text-slate-700 mb-1">
                      Donation date
                    </label>
                    <input
    id="dh-date"
    type="date"
    required
    value={donationForm.donationDate}
    onChange={(e) => setDonationForm({ ...donationForm, donationDate: e.target.value })}
    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
  />
                  </div>
                  <div>
                    <label htmlFor="dh-city" className="block text-xs font-semibold text-slate-700 mb-1">
                      City
                    </label>
                    <input
    id="dh-city"
    type="text"
    value={donationForm.city}
    onChange={(e) => setDonationForm({ ...donationForm, city: e.target.value })}
    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
  />
                  </div>
                </div>
                <div>
                  <label htmlFor="dh-notes" className="block text-xs font-semibold text-slate-700 mb-1">
                    Notes (optional)
                  </label>
                  <input
    id="dh-notes"
    type="text"
    value={donationForm.notes}
    onChange={(e) => setDonationForm({ ...donationForm, notes: e.target.value })}
    placeholder="Whole blood donation"
    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
  />
                </div>
                <button
    type="submit"
    disabled={loggingDonation}
    className="w-full py-2.5 text-xs font-semibold text-white bg-[#D62828] hover:bg-[#B91C1C] rounded-lg"
  >
                  {loggingDonation ? "Recording..." : "Record Donation"}
                </button>
              </form>
            </div>}

          {activeTab === "notifications" && <NotificationCenter />}

          {activeTab === "profile" && <form
    onSubmit={handleSaveProfile}
    className="bg-white border border-slate-200 rounded-xl p-6 max-w-3xl space-y-5"
  >
              <h2 className="text-base font-bold text-[#1E293B]">Edit Donor Profile</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ep-name" className="block text-xs font-semibold text-slate-700 mb-1">
                    Full name
                  </label>
                  <input
    id="ep-name"
    type="text"
    required
    value={profileForm.fullName}
    onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="ep-age" className="block text-xs font-semibold text-slate-700 mb-1">
                      Age
                    </label>
                    <input
    id="ep-age"
    type="number"
    min={18}
    max={75}
    value={profileForm.age}
    onChange={(e) => setProfileForm({ ...profileForm, age: e.target.value })}
    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
  />
                  </div>
                  <div>
                    <label htmlFor="ep-group" className="block text-xs font-semibold text-slate-700 mb-1">
                      Blood group
                    </label>
                    <select
    id="ep-group"
    value={profileForm.bloodGroup}
    onChange={(e) => setProfileForm({ ...profileForm, bloodGroup: e.target.value })}
    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
  >
                      {BLOOD_GROUPS.map((g) => <option key={g} value={g}>
                          {g}
                        </option>)}
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="ep-city" className="block text-xs font-semibold text-slate-700 mb-1">
                    City
                  </label>
                  <input
    id="ep-city"
    type="text"
    value={profileForm.city}
    onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
  />
                </div>
                <div>
                  <label htmlFor="ep-state" className="block text-xs font-semibold text-slate-700 mb-1">
                    State
                  </label>
                  <input
    id="ep-state"
    type="text"
    value={profileForm.state}
    onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })}
    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
  />
                </div>
                <div>
                  <label htmlFor="ep-pin" className="block text-xs font-semibold text-slate-700 mb-1">
                    PIN code
                  </label>
                  <input
    id="ep-pin"
    type="text"
    value={profileForm.pinCode}
    onChange={(e) => setProfileForm({ ...profileForm, pinCode: e.target.value })}
    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ep-phone" className="block text-xs font-semibold text-slate-700 mb-1">
                    Phone number (private)
                  </label>
                  <input
    id="ep-phone"
    type="tel"
    value={profileForm.phone}
    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
  />
                </div>
                <div>
                  <label htmlFor="ep-area" className="block text-xs font-semibold text-slate-700 mb-1">
                    Approximate neighborhood
                  </label>
                  <input
    id="ep-area"
    type="text"
    value={profileForm.approximateLocation}
    onChange={(e) => setProfileForm({ ...profileForm, approximateLocation: e.target.value })}
    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
  />
                </div>
              </div>

              <p className="text-xs text-slate-500">{CLINICAL_NOTICE}</p>

              <button
    type="submit"
    disabled={savingProfile}
    className="px-5 py-2.5 text-sm font-semibold text-white bg-[#D62828] hover:bg-[#B91C1C] rounded-lg"
  >
                {savingProfile ? "Saving..." : "Save Profile Changes"}
              </button>
            </form>}
        </>}
    </div>;
}
export {
  DonorDashboardPage as default
};
