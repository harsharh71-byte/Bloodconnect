import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, Search, ShieldCheck, X } from "lucide-react";
import { api, extractApiError } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { BLOOD_GROUPS, CLINICAL_NOTICE, formatDate } from "../utils/bloodGroups";
import { useDebounce } from "../hooks/useDebounce";
import DonorMap from "../components/DonorMap";
const CITY_PRESETS = {
  Boston: { lat: 42.3601, lng: -71.0589 },
  "New York": { lat: 40.7128, lng: -74.006 },
  Chicago: { lat: 41.8781, lng: -87.6298 },
  Austin: { lat: 30.2672, lng: -97.7431 },
  Seattle: { lat: 47.6062, lng: -122.3321 },
  "San Francisco": { lat: 37.7749, lng: -122.4194 }
};
function FindDonorsPage() {
  const { user } = useAuth();
  const [bloodGroup, setBloodGroup] = useState("");
  const [compatibleOnly, setCompatibleOnly] = useState(true);
  const [city, setCity] = useState("");
  const [stateFilter, setStateFilter] = useState("");
  const [pinCode, setPinCode] = useState("");
  const [availability, setAvailability] = useState("available");
  const [distancePreset, setDistancePreset] = useState("");
  const [maxDistanceKm, setMaxDistanceKm] = useState("");
  const [sort, setSort] = useState("relevance");
  const [page, setPage] = useState(1);
  const [donors, setDonors] = useState([]);
  const [compatibleUsed, setCompatibleUsed] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 9, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showMap, setShowMap] = useState(true);
  const [selectedDonorId, setSelectedDonorId] = useState(null);
  const [contactTarget, setContactTarget] = useState(null);
  const [contactMessage, setContactMessage] = useState("");
  const [contactHospital, setContactHospital] = useState("");
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [contactFeedback, setContactFeedback] = useState(
    null
  );
  const debouncedCity = useDebounce(city, 220);
  const debouncedState = useDebounce(stateFilter, 220);
  const debouncedPin = useDebounce(pinCode, 220);
  const fetchDonors = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {
        sort,
        page,
        limit: 9
      };
      if (bloodGroup) {
        params.bloodGroup = bloodGroup;
        params.compatibleOnly = compatibleOnly ? "true" : "false";
      }
      if (debouncedCity.trim()) params.city = debouncedCity.trim();
      if (debouncedState.trim()) params.state = debouncedState.trim();
      if (debouncedPin.trim()) params.pinCode = debouncedPin.trim();
      if (availability !== "all") params.availability = availability;
      if (distancePreset && CITY_PRESETS[distancePreset]) {
        params.lat = CITY_PRESETS[distancePreset].lat;
        params.lng = CITY_PRESETS[distancePreset].lng;
        if (maxDistanceKm) params.maxDistanceKm = maxDistanceKm;
      }
      const res = await api.get("/donors", { params });
      setDonors(res.data.donors || []);
      setPagination(res.data.pagination || { page: 1, limit: 9, total: 0, totalPages: 1 });
      setCompatibleUsed(res.data.compatibleGroupsUsed || []);
    } catch (err) {
      setError(extractApiError(err, "Unable to load blood donors right now."));
    } finally {
      setLoading(false);
    }
  }, [
    bloodGroup,
    compatibleOnly,
    debouncedCity,
    debouncedState,
    debouncedPin,
    availability,
    distancePreset,
    maxDistanceKm,
    sort,
    page
  ]);
  useEffect(() => {
    fetchDonors();
  }, [fetchDonors]);
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchDonors();
  };
  const handleResetFilters = () => {
    setBloodGroup("");
    setCompatibleOnly(true);
    setCity("");
    setStateFilter("");
    setPinCode("");
    setAvailability("available");
    setDistancePreset("");
    setMaxDistanceKm("");
    setSort("relevance");
    setPage(1);
  };
  const openContactModal = (donor) => {
    setContactTarget(donor);
    setContactMessage(
      `Hello ${donor.displayName}, we are coordinating an urgent ${donor.bloodGroup} blood request near ${donor.city}. Would you be able to connect with our hospital blood bank for screening?`
    );
    setContactHospital("");
    setContactFeedback(null);
  };
  const handleSendContactRequest = async (e) => {
    e.preventDefault();
    if (!contactTarget) return;
    if (contactMessage.trim().length < 10) {
      setContactFeedback({
        type: "err",
        text: "Please provide a brief message (at least 10 characters)."
      });
      return;
    }
    setContactSubmitting(true);
    setContactFeedback(null);
    try {
      const res = await api.post("/contact-requests", {
        donorId: contactTarget.id,
        message: contactMessage.trim(),
        hospitalName: contactHospital.trim() || void 0,
        requiredBloodGroup: bloodGroup || contactTarget.bloodGroup
      });
      setContactFeedback({ type: "ok", text: res.data.message });
    } catch (err) {
      setContactFeedback({
        type: "err",
        text: extractApiError(err, "Failed to send contact request.")
      });
    } finally {
      setContactSubmitting(false);
    }
  };
  return <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-sm font-semibold text-[#D62828]">Privacy-First Donor Directory</p>
          <h1 className="text-3xl font-bold tracking-tight text-[#1E293B]">Find Blood Donors</h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Search verified and available donors from the live MongoDB directory. Phone numbers and
            exact street addresses are never displayed—use consent-based contact requests to connect.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
    type="button"
    onClick={() => setShowMap((v) => !v)}
    className="px-4 py-2 text-xs font-semibold text-[#1E293B] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap"
  >
            {showMap ? "Hide Map View" : "Show Map View"}
          </button>
          <Link
    to="/emergency-request"
    className="px-4 py-2 text-xs font-semibold text-white bg-[#D62828] hover:bg-[#B91C1C] rounded-lg whitespace-nowrap"
  >
            Submit Emergency Request
          </Link>
        </div>
      </div>

      {
    /* Filter Bar */
  }
      <form
    onSubmit={handleSearchSubmit}
    className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
  >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label htmlFor="filter-blood" className="block text-xs font-semibold text-slate-600 mb-1">
              Required blood group
            </label>
            <select
    id="filter-blood"
    value={bloodGroup}
    onChange={(e) => {
      setBloodGroup(e.target.value);
      setPage(1);
    }}
    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#D62828]"
  >
              <option value="">All blood groups</option>
              {BLOOD_GROUPS.map((g) => <option key={g} value={g}>
                  {g}
                </option>)}
            </select>
          </div>

          <div>
            <label htmlFor="filter-city" className="block text-xs font-semibold text-slate-600 mb-1">
              City
            </label>
            <input
    id="filter-city"
    type="text"
    value={city}
    onChange={(e) => {
      setCity(e.target.value);
      setPage(1);
    }}
    placeholder="e.g., Boston, New York"
    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
          </div>

          <div>
            <label htmlFor="filter-state" className="block text-xs font-semibold text-slate-600 mb-1">
              State
            </label>
            <input
    id="filter-state"
    type="text"
    value={stateFilter}
    onChange={(e) => {
      setStateFilter(e.target.value);
      setPage(1);
    }}
    placeholder="e.g., Massachusetts"
    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
          </div>

          <div>
            <label htmlFor="filter-pin" className="block text-xs font-semibold text-slate-600 mb-1">
              PIN / Postal code
            </label>
            <input
    id="filter-pin"
    type="text"
    value={pinCode}
    onChange={(e) => {
      setPinCode(e.target.value);
      setPage(1);
    }}
    placeholder="e.g., 02114"
    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
          </div>

          <div>
            <label htmlFor="filter-avail" className="block text-xs font-semibold text-slate-600 mb-1">
              Availability
            </label>
            <select
    id="filter-avail"
    value={availability}
    onChange={(e) => {
      setAvailability(e.target.value);
      setPage(1);
    }}
    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#D62828]"
  >
              <option value="available">Available now</option>
              <option value="all">All statuses</option>
              <option value="unavailable">Currently unavailable</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
    type="checkbox"
    checked={compatibleOnly}
    disabled={!bloodGroup}
    onChange={(e) => {
      setCompatibleOnly(e.target.checked);
      setPage(1);
    }}
    className="rounded border-slate-300 text-[#D62828]"
  />
              <span>Include medically compatible RBC donor groups</span>
            </label>

            <div className="flex items-center gap-2">
              <label htmlFor="filter-ref-city" className="text-xs text-slate-600">
                Distance from:
              </label>
              <select
    id="filter-ref-city"
    value={distancePreset}
    onChange={(e) => {
      setDistancePreset(e.target.value);
      setPage(1);
    }}
    className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
  >
                <option value="">Any location</option>
                {Object.keys(CITY_PRESETS).map((c) => <option key={c} value={c}>
                    {c}
                  </option>)}
              </select>
              {distancePreset && <select
    aria-label="Maximum distance in kilometers"
    value={maxDistanceKm}
    onChange={(e) => {
      setMaxDistanceKm(e.target.value);
      setPage(1);
    }}
    className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
  >
                  <option value="">Any radius</option>
                  <option value="25">Within 25 km</option>
                  <option value="100">Within 100 km</option>
                  <option value="500">Within 500 km</option>
                </select>}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="filter-sort" className="text-xs text-slate-600">
              Sort:
            </label>
            <select
    id="filter-sort"
    value={sort}
    onChange={(e) => {
      setSort(e.target.value);
      setPage(1);
    }}
    className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
  >
              <option value="relevance">Relevance</option>
              <option value="distance">Nearest location</option>
              <option value="recent">Recently updated</option>
            </select>
            <button
    type="button"
    onClick={handleResetFilters}
    className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-[#1E293B]"
  >
              Reset
            </button>
            <button
    type="submit"
    className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-[#D62828] hover:bg-[#B91C1C] rounded-lg"
  >
              <Search className="w-3.5 h-3.5" />
              Search
            </button>
          </div>
        </div>

        {bloodGroup && compatibleUsed.length > 0 && <p className="text-xs text-slate-600">
            Showing {compatibleOnly ? "RBC-compatible" : "exact"} donor groups for{" "}
            <span className="font-mono font-semibold text-[#D62828]">{bloodGroup}</span>:{" "}
            <span className="font-mono">{compatibleUsed.join(" \xB7 ")}</span>
          </p>}
      </form>

      {
    /* OpenStreetMap approximate locations */
  }
      {showMap && <DonorMap
    donors={donors}
    selectedDonorId={selectedDonorId}
    onSelectDonor={(donor) => setSelectedDonorId(donor.id)}
  />}

      {
    /* Results Header */
  }
      <div className="flex items-center justify-between text-sm text-slate-600">
        <p className="tabular-nums">
          {loading ? "Searching donor registry..." : `${pagination.total} donor${pagination.total === 1 ? "" : "s"} matched`}
        </p>
        <p className="text-xs text-slate-500 hidden sm:block">
          Sample profiles are clearly marked · Clinical cross-match required at blood bank
        </p>
      </div>

      {error && <div role="alert" className="p-4 rounded-xl bg-[#FEE2E2] text-[#991B1B] text-sm">
          {error}
        </div>}

      {
    /* Donor Cards Grid */
  }
      {loading ? <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((n) => <div
    key={n}
    className="bg-white border border-slate-200 rounded-xl p-5 h-52 animate-pulse"
  />)}
        </div> : donors.length === 0 ? <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <h2 className="text-lg font-bold text-[#1E293B]">No matching blood donors found</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Try enabling medically compatible RBC donor groups, widening your city or distance
            filter, or submit an emergency blood request so local coordinators can assist.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <button
    type="button"
    onClick={handleResetFilters}
    className="px-4 py-2 text-sm font-semibold text-[#1E293B] border border-slate-300 rounded-lg hover:bg-slate-50"
  >
              Clear Filters
            </button>
            <Link
    to="/emergency-request"
    className="px-4 py-2 text-sm font-semibold text-white bg-[#D62828] rounded-lg hover:bg-[#B91C1C]"
  >
              Submit Emergency Request
            </Link>
          </div>
        </div> : <div
    data-testid="donor-results-grid"
    className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
  >
          {donors.map((donor) => <article
    key={donor.id}
    className={`bg-white border rounded-xl p-5 flex flex-col justify-between gap-4 transition-colors ${selectedDonorId === donor.id ? "border-[#D62828] ring-1 ring-[#D62828]/20" : "border-slate-200 hover:border-slate-300"}`}
  >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-[#1E293B]">{donor.displayName}</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {donor.isAvailable ? <span className="text-emerald-700 font-semibold">Available</span> : <span className="text-slate-500 font-medium">Unavailable</span>}
                      <span aria-hidden="true"> · </span>
                      <span>{donor.isVerified ? "Verified profile" : "Pending verification"}</span>
                      {donor.isDemoData && <>
                          <span aria-hidden="true"> · </span>
                          <span>Sample</span>
                        </>}
                    </p>
                  </div>
                  <span className="text-xl font-extrabold font-mono text-[#D62828] tabular-nums shrink-0">
                    {donor.bloodGroup}
                  </span>
                </div>

                <div className="space-y-1.5 text-sm text-slate-600 pt-1">
                  <p className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>
                      {donor.city}, {donor.state} ({donor.pinCode})
                    </span>
                  </p>
                  <p className="text-xs text-slate-500">
                    Approx. area: {donor.approximateArea}
                    {donor.distanceKm !== null ? ` \xB7 ${donor.distanceKm} km away` : ""}
                  </p>
                  <p className="text-xs text-slate-500">
                    Last donation: {formatDate(donor.lastDonationDate)}
                  </p>
                </div>

                {donor.guidance.requiresIntervalConfirmation && <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                    Recent donation recorded — confirm 56-day interval with blood bank.
                  </p>}
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                <span className="text-xs text-slate-500 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
                  Contact hidden
                </span>
                <button
    type="button"
    onClick={() => openContactModal(donor)}
    className="px-3.5 py-2 text-xs font-semibold text-white bg-[#D62828] hover:bg-[#B91C1C] rounded-lg transition-colors whitespace-nowrap"
  >
                  Request Contact
                </button>
              </div>
            </article>)}
        </div>}

      {
    /* Pagination */
  }
      {pagination.totalPages > 1 && <div className="flex items-center justify-center gap-3 pt-4">
          <button
    type="button"
    disabled={page <= 1}
    onClick={() => setPage((p) => Math.max(1, p - 1))}
    className="px-4 py-2 text-xs font-semibold border border-slate-300 rounded-lg bg-white disabled:opacity-50 hover:bg-slate-50"
  >
            Previous
          </button>
          <span className="text-xs text-slate-600 tabular-nums">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
    type="button"
    disabled={page >= pagination.totalPages}
    onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
    className="px-4 py-2 text-xs font-semibold border border-slate-300 rounded-lg bg-white disabled:opacity-50 hover:bg-slate-50"
  >
            Next
          </button>
        </div>}

      {
    /* Consent-Based Contact Request Modal */
  }
      {contactTarget && <div
    role="dialog"
    aria-modal="true"
    aria-labelledby="contact-modal-title"
    className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
  >
          <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="contact-modal-title" className="text-lg font-bold text-[#1E293B]">
                  Request Consent to Contact {contactTarget.displayName}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {contactTarget.bloodGroup} · {contactTarget.city}, {contactTarget.state}
                </p>
              </div>
              <button
    type="button"
    aria-label="Close contact request dialog"
    onClick={() => setContactTarget(null)}
    className="p-1 text-slate-400 hover:text-slate-700"
  >
                <X className="w-5 h-5" />
              </button>
            </div>

            {!user ? <div className="space-y-4">
                <p className="text-sm text-slate-600">
                  Please sign in before sending a consent-based contact request. This protects donor
                  privacy and lets you view their response in your dashboard.
                </p>
                <div className="flex gap-3">
                  <Link
    to="/login"
    className="px-4 py-2 text-sm font-semibold text-white bg-[#D62828] rounded-lg"
  >
                    Sign In
                  </Link>
                  <button
    type="button"
    onClick={() => setContactTarget(null)}
    className="px-4 py-2 text-sm font-medium text-slate-600 border border-slate-300 rounded-lg"
  >
                    Cancel
                  </button>
                </div>
              </div> : <form onSubmit={handleSendContactRequest} className="space-y-4">
                {contactFeedback && <div
    role="alert"
    className={`p-3 rounded-lg text-xs font-medium ${contactFeedback.type === "ok" ? "bg-emerald-50 text-emerald-800 border border-emerald-200" : "bg-[#FEE2E2] text-[#991B1B]"}`}
  >
                    {contactFeedback.text}
                  </div>}

                <div>
                  <label
    htmlFor="cr-hospital"
    className="block text-xs font-semibold text-[#1E293B] mb-1"
  >
                    Hospital / Blood Bank name (optional)
                  </label>
                  <input
    id="cr-hospital"
    type="text"
    value={contactHospital}
    onChange={(e) => setContactHospital(e.target.value)}
    placeholder="e.g., Harborview General Medical Center"
    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
                </div>

                <div>
                  <label
    htmlFor="cr-message"
    className="block text-xs font-semibold text-[#1E293B] mb-1"
  >
                    Coordination message
                  </label>
                  <textarea
    id="cr-message"
    rows={4}
    required
    value={contactMessage}
    onChange={(e) => setContactMessage(e.target.value)}
    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#D62828]"
  />
                </div>

                <p className="text-xs text-slate-500">{CLINICAL_NOTICE}</p>

                <div className="flex justify-end gap-3 pt-1">
                  <button
    type="button"
    onClick={() => setContactTarget(null)}
    className="px-4 py-2 text-sm font-medium text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50"
  >
                    Close
                  </button>
                  <button
    type="submit"
    disabled={contactSubmitting || contactFeedback?.type === "ok"}
    className="px-4 py-2 text-sm font-semibold text-white bg-[#D62828] hover:bg-[#B91C1C] disabled:opacity-60 rounded-lg"
  >
                    {contactSubmitting ? "Sending..." : "Send Contact Request"}
                  </button>
                </div>
              </form>}
          </div>
        </div>}
    </div>;
}
export {
  FindDonorsPage as default
};
