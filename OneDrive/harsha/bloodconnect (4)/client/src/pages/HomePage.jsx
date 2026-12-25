import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, Droplet, MapPin, ShieldCheck } from "lucide-react";
import { usePlatformStats } from "../hooks/usePlatformStats";
import { BLOOD_GROUPS, CLINICAL_NOTICE, COMPATIBLE_DONORS_MAP } from "../utils/bloodGroups";
const HERO_IMAGE = "/src/assets/images/hero_blood_coordination_1797036517295.jpg";
const AWARENESS_IMAGE = "/src/assets/images/awareness_donor_care_1797036517366.jpg";
const DISPATCH_IMAGE = "/src/assets/images/emergency_dispatch_care_1797036517640.jpg";
const SAMPLE_TESTIMONIALS = [
  {
    name: "Dr. Miriam Al-Mansoor",
    role: "Transfusion Coordinator \xB7 Harborview General (Sample Story)",
    quote: "When an unexpected surgical case required O- units overnight, BloodConnect notified compatible available local donors within minutes while keeping every donor\u2019s personal phone private until they consented."
  },
  {
    name: "Karan Mehta",
    role: "Regular Voluntary Donor \xB7 Boston (Sample Story)",
    quote: "I only receive alerts when my blood group is actually compatible and nearby, and I can pause my availability anytime right after a donation."
  },
  {
    name: "Sarah & Thomas Gallagher",
    role: "Patient Family \xB7 New York (Sample Story)",
    quote: "Tracking our verified emergency request status in one place removed hours of stressful phone calls while the hospital blood bank coordinated screening."
  }
];
function HomePage() {
  const { stats, loading: statsLoading } = usePlatformStats();
  const [selectedGroup, setSelectedGroup] = useState("A+");
  const [imgErrors, setImgErrors] = useState({});
  const compatibleDonorsForSelected = COMPATIBLE_DONORS_MAP[selectedGroup];
  return <div>
      {
    /* Hero Section */
  }
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="text-sm font-semibold text-[#D62828]">
                Emergency Blood Donor Coordination Network
              </p>
              <h1
    className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#1E293B] leading-[1.12]"
    style={{ textWrap: "balance" }}
  >
                Every Drop Counts. Every Donor Matters.
              </h1>
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                BloodConnect coordinates verified blood donors, hospital teams, and patient
                families during urgent shortages—using medically reviewed compatibility rules,
                approximate location search, and strict consent-first privacy.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
    to="/donors"
    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#D62828] hover:bg-[#B91C1C] rounded-lg transition-colors whitespace-nowrap"
  >
                  Find Blood Donors
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
    to="/emergency-request"
    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#D62828] bg-[#FEE2E2]/60 hover:bg-[#FEE2E2] border border-[#D62828]/20 rounded-lg transition-colors whitespace-nowrap"
  >
                  Emergency Blood Request
                </Link>
                <Link
    to="/donor-register"
    className="inline-flex items-center px-4 py-3 text-sm font-semibold text-[#1E293B] hover:text-[#D62828] transition-colors whitespace-nowrap"
  >
                  Become a Donor
                </Link>
              </div>

              <p className="text-xs text-slate-500 leading-relaxed pt-2 max-w-xl">
                Donor phone numbers and exact home addresses are never published publicly. Contact
                information is shared only after a donor explicitly accepts a coordination request.
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[280px] lg:min-h-[380px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                {!imgErrors.hero ? <img
    src={HERO_IMAGE}
    alt="Hospital transfusion coordinators reviewing emergency blood donor readiness"
    referrerPolicy="no-referrer"
    onError={() => setImgErrors((prev) => ({ ...prev, hero: true }))}
    className="w-full h-full object-cover"
  /> : <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-slate-100 to-rose-50">
                    <Droplet className="w-10 h-10 text-[#D62828] mb-3" />
                    <p className="text-sm font-semibold text-[#1E293B]">
                      Hospital Transfusion Coordination Center
                    </p>
                  </div>}
              </div>
            </div>
          </div>

          {
    /* Full-width 4-column Live Database Statistics Strip */
  }
          <div className="mt-12 pt-10 border-t border-slate-200">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
              <div className="space-y-1">
                <p className="text-xs font-medium text-slate-500">Registered Donors</p>
                <p
    data-testid="stat-registered-donors"
    className="text-3xl font-extrabold text-[#1E293B] tabular-nums"
  >
                  {statsLoading ? "\u2014" : stats?.registeredDonors ?? 0}
                </p>
                <p className="text-xs text-slate-500 tabular-nums">
                  {statsLoading ? "Loading database..." : `${stats?.availableDonors ?? 0} currently available`}
                </p>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-medium text-slate-500">Successful Blood Requests</p>
                <p
    data-testid="stat-fulfilled-requests"
    className="text-3xl font-extrabold text-[#1E293B] tabular-nums"
  >
                  {statsLoading ? "\u2014" : stats?.successfulRequests ?? 0}
                </p>
                <p className="text-xs text-slate-500 tabular-nums">
                  {statsLoading ? "Loading database..." : `${stats?.activeRequests ?? 0} open emergency cases`}
                </p>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-medium text-slate-500">Available Blood Groups</p>
                <p
    data-testid="stat-blood-groups"
    className="text-3xl font-extrabold text-[#D62828] tabular-nums"
  >
                  {statsLoading ? "\u2014" : `${stats?.availableBloodGroupsCount ?? 0} / 8`}
                </p>
                <p className="text-xs text-slate-500 truncate">
                  {stats?.availableBloodGroups?.length ? stats.availableBloodGroups.join(" \xB7 ") : "All major ABO/Rh types"}
                </p>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-medium text-slate-500">Lives Supported</p>
                <p
    data-testid="stat-lives-supported"
    className="text-3xl font-extrabold text-[#1E293B] tabular-nums"
  >
                  {statsLoading ? "\u2014" : stats?.livesSupported ?? 0}
                </p>
                <p className="text-xs text-slate-500">
                  Recorded fulfilled requests &amp; logged units
                </p>
              </div>
            </div>
            {stats?.includesDemoData && <p className="mt-4 text-xs text-slate-500">
                Figures reflect live MongoDB records, including clearly labelled demonstration seed
                profiles for testing.
              </p>}
          </div>
        </div>
      </section>

      {
    /* How It Works */
  }
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="max-w-2xl space-y-2 mb-12">
          <p className="text-sm font-semibold text-[#D62828]">Coordination Workflow</p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1E293B]">
            How BloodConnect coordinates urgent requests
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Built to reduce search time during critical shortages without compromising donor privacy
            or blood bank clinical screening.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <p className="text-xs font-mono font-semibold text-[#D62828]">01</p>
            <h3 className="text-lg font-bold text-[#1E293B]">
              Submit or Search by Compatibility
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Hospitals and families filter available local donors by exact or medically compatible
              RBC blood group, city, postal code, and approximate distance—or submit a tracked
              emergency request.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <p className="text-xs font-mono font-semibold text-[#D62828]">02</p>
            <h3 className="text-lg font-bold text-[#1E293B]">
              Targeted Real-Time Donor Alerts
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Only compatible, available, consenting donors in the relevant region receive instant
              in-app notifications. Donors with a recent donation inside the 56-day interval are
              automatically excluded from urgent blasts.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <p className="text-xs font-mono font-semibold text-[#D62828]">03</p>
            <h3 className="text-lg font-bold text-[#1E293B]">
              Consent-First Contact &amp; Blood Bank Screening
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Donors review the hospital request and choose to accept or decline before any phone or
              email is shared. Final medical eligibility and cross-matching always occur at the
              hospital blood bank.
            </p>
          </div>
        </div>
      </section>

      {
    /* Blood Donation Awareness & Interactive RBC Compatibility Guide */
  }
      <section className="bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-6 space-y-6">
              <div className="space-y-2">
                <p className="text-sm font-semibold text-[#D62828]">Blood Donation Awareness</p>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1E293B]">
                  Understanding red blood cell compatibility
                </h2>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  Select a recipient blood group below to view medically standard red blood cell
                  (RBC) donor compatibility. Even when types match on paper, a licensed blood bank
                  must perform direct cross-matching prior to transfusion.
                </p>
              </div>

              <div
    role="group"
    aria-label="Select recipient blood group"
    className="flex flex-wrap gap-2"
  >
                {BLOOD_GROUPS.map((group) => <button
    key={group}
    type="button"
    onClick={() => setSelectedGroup(group)}
    className={`px-3.5 py-2 text-sm font-semibold rounded-lg border transition-colors tabular-nums ${selectedGroup === group ? "bg-[#D62828] text-white border-[#D62828]" : "bg-white text-[#1E293B] border-slate-200 hover:border-slate-400"}`}
  >
                    {group}
                  </button>)}
              </div>

              <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-5 space-y-3">
                <p className="text-sm font-semibold text-[#1E293B]">
                  Compatible RBC donors for a{" "}
                  <span className="text-[#D62828] font-mono">{selectedGroup}</span> recipient:
                </p>
                <p className="text-base font-mono font-semibold text-[#1E293B]">
                  {compatibleDonorsForSelected.join("  \xB7  ")}
                </p>
                <p className="text-xs text-slate-600 leading-relaxed">{CLINICAL_NOTICE}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 text-sm text-slate-600">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-[#D62828] shrink-0 mt-0.5" />
                  <span>
                    Standard whole blood donations typically follow a 56-day recovery interval,
                    confirmed by clinical staff.
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-5 h-5 text-[#D62828] shrink-0 mt-0.5" />
                  <span>
                    Donors stay in control of availability status and may pause visibility at any
                    time from their dashboard.
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-6">
              <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 aspect-[4/3]">
                {!imgErrors.awareness ? <img
    src={AWARENESS_IMAGE}
    alt="Modern sunlit blood donation clinic with donor care staff"
    referrerPolicy="no-referrer"
    onError={() => setImgErrors((prev) => ({ ...prev, awareness: true }))}
    className="w-full h-full object-cover"
  /> : <div className="w-full h-full flex items-center justify-center p-8 text-slate-500">
                    Voluntary Blood Donation Clinic Care
                  </div>}
              </div>
            </div>
          </div>
        </div>
      </section>

      {
    /* Clearly Labelled Sample Testimonials */
  }
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div className="space-y-1.5">
            <p className="text-sm font-semibold text-[#D62828]">
              Sample Perspectives (Demonstration Content)
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1E293B]">
              Designed for coordinators, donors, and families
            </h2>
          </div>
          <p className="text-xs text-slate-500 max-w-sm">
            The quotes below are clearly labelled sample illustrations of how each role uses the
            platform.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {SAMPLE_TESTIMONIALS.map((item) => <blockquote
    key={item.name}
    className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5"
  >
              <p className="text-sm text-slate-700 leading-relaxed">“{item.quote}”</p>
              <footer className="pt-4 border-t border-slate-100">
                <p className="text-sm font-bold text-[#1E293B]">{item.name}</p>
                <p className="text-xs text-slate-500 mt-0.5">{item.role}</p>
              </footer>
            </blockquote>)}
        </div>
      </section>

      {
    /* Bottom Emergency Readiness CTA */
  }
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6">
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-8 sm:p-12 flex flex-col justify-center space-y-5">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1E293B]">
              Ready to strengthen emergency blood response in your city?
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
              Join as a verified voluntary donor with full privacy controls, or submit an urgent
              hospital request to alert compatible nearby donors immediately.
            </p>
            <ul className="space-y-2 text-sm text-slate-600">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#D62828] shrink-0" />
                Real-time Socket.IO alerts to compatible, available local donors
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#D62828] shrink-0" />
                Dedicated Donor, Recipient, and Admin coordination dashboards
              </li>
            </ul>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
    to="/donor-register"
    className="px-5 py-2.5 text-sm font-semibold text-white bg-[#D62828] hover:bg-[#B91C1C] rounded-lg transition-colors"
  >
                Register as a Donor
              </Link>
              <Link
    to="/emergency-request"
    className="px-5 py-2.5 text-sm font-semibold text-[#1E293B] border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
  >
                Create Emergency Request
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 min-h-[240px] bg-slate-100">
            {!imgErrors.dispatch ? <img
    src={DISPATCH_IMAGE}
    alt="Hospital emergency readiness entrance and medical courier vehicle"
    referrerPolicy="no-referrer"
    onError={() => setImgErrors((prev) => ({ ...prev, dispatch: true }))}
    className="w-full h-full object-cover"
  /> : <div className="w-full h-full flex items-center justify-center p-8 text-slate-500">
                Hospital Emergency Readiness
              </div>}
          </div>
        </div>
      </section>
    </div>;
}
export {
  HomePage as default
};
