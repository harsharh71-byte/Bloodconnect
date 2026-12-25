import { Link } from "react-router-dom";
import { CLINICAL_NOTICE } from "../utils/bloodGroups";
function Footer() {
  return <footer className="bg-white border-t border-slate-200 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5 space-y-3">
            <Link to="/" className="text-lg font-extrabold tracking-tight text-[#1E293B]">
              Blood<span className="text-[#D62828]">Connect</span>
            </Link>
            <p className="text-sm text-slate-600 leading-relaxed max-w-md">
              Emergency blood donor coordination platform connecting voluntary donors, hospital
              coordinators, and recipients with privacy-first consent workflows.
            </p>
            <p className="text-xs text-slate-500 leading-relaxed max-w-md pt-2">
              {CLINICAL_NOTICE}
            </p>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <h3 className="text-sm font-semibold text-[#1E293B]">Coordination</h3>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/donors" className="hover:text-[#D62828] transition-colors">
                  Find Blood Donors
                </Link>
              </li>
              <li>
                <Link to="/emergency-request" className="hover:text-[#D62828] transition-colors">
                  Submit Emergency Request
                </Link>
              </li>
              <li>
                <Link to="/donor-register" className="hover:text-[#D62828] transition-colors">
                  Register as a Donor
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-[#D62828] transition-colors">
                  Member Sign In
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-2.5">
            <h3 className="text-sm font-semibold text-[#1E293B]">Coordination Desk & Support</h3>
            <p className="text-sm text-slate-600">
              24/7 Hospital Coordination Desk: coordination@bloodconnect.local
            </p>
            <p className="text-sm text-slate-600">
              Emergency Support Line: +1 (800) 555-0199 (Sample Helpline)
            </p>
            <p className="text-xs text-slate-500 pt-1">
              In life-threatening emergencies, always contact your local emergency services and
              nearest licensed blood bank first.
            </p>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500">
          <p>© {(/* @__PURE__ */ new Date()).getFullYear()} BloodConnect Coordination Network. All rights reserved.</p>
          <p>Privacy-first consent-based donor discovery · No public phone or address exposure</p>
        </div>
      </div>
    </footer>;
}
export {
  Footer as default
};
