import { VERIFICATION_DOCS, VERIFICATION_STATUS } from "../constants/verification";
import { formatMonthYear } from "./formatters";

const KNOWN = new Set(Object.values(VERIFICATION_STATUS));

// One document's state, ready to show: { status, detail, canUpload }.
// entry is the stored record ({ status, submitted_at, reviewed_at, note }) or undefined.
export function describeVerificationDoc(entry) {
  const status = KNOWN.has(entry?.status) ? entry.status : VERIFICATION_STATUS.NONE;

  switch (status) {
    case VERIFICATION_STATUS.VERIFIED:
      return {
        status,
        detail: entry.reviewed_at ? `Verified ${formatMonthYear(entry.reviewed_at)}` : "Verified",
        canUpload: false, // a verified document stays as it is
      };
    case VERIFICATION_STATUS.PENDING:
      return {
        status,
        detail: "Uploaded. We'll check it and update this page.",
        canUpload: true, // they can swap in a better photo while it waits
      };
    case VERIFICATION_STATUS.REJECTED:
      return {
        status,
        detail: entry.note?.trim() || "We couldn't verify this one. Upload a clearer photo.",
        canUpload: true,
      };
    default:
      return { status, detail: "Not uploaded yet.", canUpload: true };
  }
}

// The account as a whole: verified only when every document is.
export function isAccountVerified(record) {
  return VERIFICATION_DOCS.every(({ key }) => record?.[key]?.status === VERIFICATION_STATUS.VERIFIED);
}

// How many documents still need something from the member (not uploaded, or turned down)
export function verificationTodo(record) {
  return VERIFICATION_DOCS.filter(({ key }) => {
    const { status } = describeVerificationDoc(record?.[key]);
    return status === VERIFICATION_STATUS.NONE || status === VERIFICATION_STATUS.REJECTED;
  }).length;
}
