const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const REQUEST_STATUSES = [
  "Pending",
  "Verified",
  "Donor Contacted",
  "Fulfilled",
  "Cancelled",
  "Expired"
];
const COMPATIBLE_DONORS_MAP = {
  "O-": ["O-"],
  "O+": ["O+", "O-"],
  "A-": ["A-", "O-"],
  "A+": ["A+", "A-", "O+", "O-"],
  "B-": ["B-", "O-"],
  "B+": ["B+", "B-", "O+", "O-"],
  "AB-": ["AB-", "A-", "B-", "O-"],
  "AB+": ["AB+", "AB-", "A+", "A-", "B+", "B-", "O+", "O-"]
};
const CLINICAL_NOTICE = "BloodConnect coordinates contact between recipients and potential donors. Final donor eligibility, donation interval clearance, and cross-match compatibility must always be confirmed by qualified medical personnel or the blood bank.";
function formatDate(value) {
  if (!value) return "Not shared";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Invalid date";
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric"
  });
}
function formatDateTime(value) {
  if (!value) return "\u2014";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "\u2014";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}
function getStatusTextClass(status) {
  switch (status) {
    case "Fulfilled":
    case "Accepted":
    case "Verified":
      return "text-emerald-700 font-semibold";
    case "Donor Contacted":
      return "text-sky-700 font-semibold";
    case "Pending":
      return "text-amber-700 font-semibold";
    case "Cancelled":
    case "Declined":
    case "Expired":
    case "suspended":
      return "text-slate-500 font-medium";
    default:
      return "text-slate-700 font-medium";
  }
}
function getPriorityTextClass(priority) {
  switch (priority) {
    case "Critical":
      return "text-[#D62828] font-bold";
    case "Urgent":
      return "text-amber-700 font-semibold";
    default:
      return "text-slate-600 font-medium";
  }
}
export {
  BLOOD_GROUPS,
  CLINICAL_NOTICE,
  COMPATIBLE_DONORS_MAP,
  REQUEST_STATUSES,
  formatDate,
  formatDateTime,
  getPriorityTextClass,
  getStatusTextClass
};
