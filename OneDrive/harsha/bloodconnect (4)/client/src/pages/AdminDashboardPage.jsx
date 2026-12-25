import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Download } from "lucide-react";
import { api, extractApiError } from "../services/api";
import { useAuth } from "../context/AuthContext";
import {
  formatDate,
  getPriorityTextClass,
  getStatusTextClass,
  REQUEST_STATUSES
} from "../utils/bloodGroups";
function AdminDashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview");
  const [dashboard, setDashboard] = useState(null);
  const [users, setUsers] = useState([]);
  const [donors, setDonors] = useState([]);
  const [requests, setRequests] = useState([]);
  const [userSearch, setUserSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const loadAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [dashRes, usersRes, donorsRes, reqRes] = await Promise.all([
        api.get("/admin/dashboard"),
        api.get("/admin/users"),
        api.get("/admin/donors"),
        api.get("/admin/requests")
      ]);
      setDashboard(dashRes.data);
      setUsers(usersRes.data.users || []);
      setDonors(donorsRes.data.donors || []);
      setRequests(reqRes.data.requests || []);
    } catch (err) {
      setError(extractApiError(err, "Failed to load administrator dashboard."));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    loadAll();
  }, [loadAll]);
  const handleVerifyDonor = async (donorId, nextVerified) => {
    setFeedback("");
    setError("");
    try {
      const res = await api.patch(`/admin/donors/${donorId}/verify`, {
        isVerified: nextVerified
      });
      setFeedback(res.data.message);
      await loadAll();
    } catch (err) {
      setError(extractApiError(err, "Failed to update donor verification."));
    }
  };
  const handleToggleUserStatus = async (userId, nextStatus) => {
    setFeedback("");
    setError("");
    try {
      const res = await api.patch(`/admin/users/${userId}/status`, { status: nextStatus });
      setFeedback(res.data.message);
      await loadAll();
    } catch (err) {
      setError(extractApiError(err, "Failed to update user account status."));
    }
  };
  const handleRequestStatusChange = async (requestId, status) => {
    setFeedback("");
    setError("");
    try {
      const res = await api.patch(`/requests/${requestId}/status`, { status });
      setFeedback(res.data.message);
      await loadAll();
    } catch (err) {
      setError(extractApiError(err, "Failed to update blood request status."));
    }
  };
  const handleDownloadReport = async () => {
    try {
      const res = await api.get("/admin/reports");
      const blob = new Blob([JSON.stringify(res.data, null, 2)], {
        type: "application/json"
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `bloodconnect-report-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setFeedback("Platform report generated and downloaded.");
    } catch (err) {
      setError(extractApiError(err, "Failed to generate report."));
    }
  };
  const filteredUsers = users.filter((u) => {
    if (!userSearch.trim()) return true;
    const q = userSearch.trim().toLowerCase();
    return u.fullName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || u.city.toLowerCase().includes(q);
  });
  const maxGroupTotal = Math.max(
    1,
    ...dashboard?.donorsByBloodGroup.map((g) => g.total) || [1]
  );
  return <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-semibold text-[#D62828]">Admin Coordination Console</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1E293B] mt-0.5">
            Platform Oversight &amp; Verification
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Signed in as {user?.fullName} ({user?.email}) · Live MongoDB records
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
    type="button"
    onClick={handleDownloadReport}
    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#D62828] hover:bg-[#B91C1C] rounded-lg whitespace-nowrap"
  >
            <Download className="w-3.5 h-3.5" />
            Export Report
          </button>
        </div>
      </div>

      {feedback && <div role="status" className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm">
          {feedback}
        </div>}
      {error && <div role="alert" className="p-3.5 rounded-lg bg-[#FEE2E2] text-[#991B1B] text-sm">
          {error}
        </div>}

      {loading || !dashboard ? <div className="bg-white border border-slate-200 rounded-xl p-8 text-sm text-slate-500">
          Loading platform analytics...
        </div> : <>
          {
    /* KPI Strip */
  }
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Total Users</p>
              <p className="text-2xl font-extrabold text-[#1E293B] tabular-nums mt-1">
                {dashboard.metrics.totalUsers}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Total Donors</p>
              <p className="text-2xl font-extrabold text-[#1E293B] tabular-nums mt-1">
                {dashboard.metrics.totalDonors}
              </p>
              <p className="text-xs text-slate-500 mt-1 tabular-nums">
                {dashboard.metrics.verifiedDonors} verified
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Total Requests</p>
              <p className="text-2xl font-extrabold text-[#1E293B] tabular-nums mt-1">
                {dashboard.metrics.totalRequests}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Pending Requests</p>
              <p className="text-2xl font-extrabold text-amber-700 tabular-nums mt-1">
                {dashboard.metrics.pendingRequests}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Fulfilled Requests</p>
              <p className="text-2xl font-extrabold text-emerald-700 tabular-nums mt-1">
                {dashboard.metrics.fulfilledRequests}
              </p>
            </div>
          </div>

          {
    /* Segmented Navigation Tabs */
  }
          <div role="tablist" className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg w-fit">
            {[
    ["overview", "Analytics & Activity"],
    ["requests", `Emergency Requests (${requests.length})`],
    ["donors", `Donor Verification (${donors.length})`],
    ["users", `User Management (${users.length})`]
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
    /* Donors by Blood Group */
  }
              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div>
                  <h2 className="text-base font-bold text-[#1E293B]">Donors by Blood Group</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Live inventory breakdown across all 8 ABO/Rh groups
                  </p>
                </div>
                <div className="space-y-3">
                  {dashboard.donorsByBloodGroup.map((row) => <div key={row.bloodGroup} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-bold text-[#1E293B]">
                          {row.bloodGroup}
                        </span>
                        <span className="text-slate-600 tabular-nums">
                          {row.available} available / {row.total} total
                        </span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden relative">
                        <div
    className="h-full bg-slate-300 rounded-full"
    style={{ width: `${Math.round(row.total / maxGroupTotal * 100)}%` }}
  />
                        <div
    className="h-full bg-[#D62828] rounded-full absolute inset-y-0 left-0"
    style={{ width: `${Math.round(row.available / maxGroupTotal * 100)}%` }}
  />
                      </div>
                    </div>)}
                </div>
              </div>

              {
    /* Recent Activity */
  }
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100">
                  <h2 className="text-base font-bold text-[#1E293B]">Recent Emergency Requests</h2>
                </div>
                <div className="divide-y divide-slate-100">
                  {dashboard.recentActivity.requests.map((r) => <div
    key={r.id}
    className="px-6 py-3.5 flex items-center justify-between gap-4 text-sm"
  >
                      <div>
                        <p className="font-semibold text-[#1E293B]">
                          <span className="font-mono text-xs text-slate-500 mr-2">
                            {r.requestCode}
                          </span>
                          {r.hospitalName} ({r.hospitalCity})
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          <span className={getPriorityTextClass(r.priority)}>{r.priority}</span>
                          <span aria-hidden="true"> · </span>
                          <span className={getStatusTextClass(r.status)}>{r.status}</span>
                          {r.isDemoData ? " \xB7 Sample" : ""}
                        </p>
                      </div>
                      <span className="font-mono font-bold text-[#D62828]">
                        {r.requiredBloodGroup}
                      </span>
                    </div>)}
                </div>
              </div>
            </div>}

          {activeTab === "requests" && <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 bg-slate-50">
                    <th className="py-3 px-4">Request ID</th>
                    <th className="py-3 px-4">Hospital &amp; Case</th>
                    <th className="py-3 px-4">Group / Units</th>
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-4">Status Control</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {requests.map((req) => <tr key={req.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                        {req.requestCode}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-[#1E293B]">{req.hospitalName}</p>
                        <p className="text-xs text-slate-500">
                          {req.hospitalCity} · {req.patientIdentifier} · By {formatDate(req.requiredDate)}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                        <span className="font-mono font-bold text-[#D62828]">
                          {req.requiredBloodGroup}
                        </span>{" "}
                        <span className="text-xs text-slate-500">({req.unitsRequired} u)</span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs">
                        <span className={getPriorityTextClass(req.priority)}>{req.priority}</span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <select
    aria-label={`Change status for ${req.requestCode}`}
    value={req.status}
    onChange={(e) => handleRequestStatusChange(req.id, e.target.value)}
    className="px-2.5 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-white"
  >
                          {REQUEST_STATUSES.map((st) => <option key={st} value={st}>
                              {st}
                            </option>)}
                        </select>
                      </td>
                    </tr>)}
                </tbody>
              </table>
            </div>}

          {activeTab === "donors" && <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 bg-slate-50">
                    <th className="py-3 px-4">Donor</th>
                    <th className="py-3 px-4">Blood Group</th>
                    <th className="py-3 px-4">Location</th>
                    <th className="py-3 px-4">Availability</th>
                    <th className="py-3 px-4 text-right">Verification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {donors.map((d) => <tr key={d.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-[#1E293B]">{d.fullName}</p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          Age {d.age} {d.isDemoData ? "\xB7 Sample" : ""}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-[#D62828]">
                        {d.bloodGroup}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        {d.city}, {d.state} ({d.pinCode})
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        {d.isAvailable ? <span className="text-emerald-700 font-semibold">Available</span> : <span className="text-slate-500">Unavailable</span>}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
    type="button"
    onClick={() => handleVerifyDonor(d.id, !d.isVerified)}
    className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${d.isVerified ? "text-slate-700 border-slate-300 bg-white hover:bg-slate-50" : "text-white bg-[#D62828] border-[#D62828] hover:bg-[#B91C1C]"}`}
  >
                          {d.isVerified ? "Verified (Revoke)" : "Verify Donor"}
                        </button>
                      </td>
                    </tr>)}
                </tbody>
              </table>
            </div>}

          {activeTab === "users" && <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-4">
                <input
    type="search"
    aria-label="Search users by name, email, or city"
    value={userSearch}
    onChange={(e) => setUserSearch(e.target.value)}
    placeholder="Search users by name, email, or city..."
    className="w-full max-w-sm px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
                <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
                  {filteredUsers.length} account(s)
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 bg-slate-50">
                      <th className="py-3 px-4">User</th>
                      <th className="py-3 px-4">Role</th>
                      <th className="py-3 px-4">Location</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredUsers.map((u) => <tr key={u.id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-[#1E293B]">{u.fullName}</p>
                          <p className="text-xs text-slate-500">{u.email}</p>
                        </td>
                        <td className="py-3.5 px-4 text-xs capitalize text-slate-700">{u.role}</td>
                        <td className="py-3.5 px-4 text-xs text-slate-600">
                          {u.city}, {u.state}
                        </td>
                        <td className="py-3.5 px-4 text-xs capitalize">
                          <span
    className={u.status === "active" ? "text-emerald-700 font-semibold" : "text-[#D62828] font-semibold"}
  >
                            {u.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          {u.id !== user?.id && <button
    type="button"
    onClick={() => handleToggleUserStatus(
      u.id,
      u.status === "active" ? "suspended" : "active"
    )}
    className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50 text-slate-700"
  >
                              {u.status === "active" ? "Suspend" : "Reactivate"}
                            </button>}
                        </td>
                      </tr>)}
                  </tbody>
                </table>
              </div>
            </div>}
        </>}
    </div>;
}
export {
  AdminDashboardPage as default
};
