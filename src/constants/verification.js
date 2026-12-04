// Documents a member can submit to get their account verified. A CaRent admin reviews each
// one in the Firebase console and sets its status (see firebase/README.md).
export const VERIFICATION_DOCS = [
  {
    key: "government_id",
    label: "Government ID",
    hint: "Passport, PhilSys national ID, UMID or another photo ID.",
  },
  {
    key: "drivers_license",
    label: "Driver's license",
    hint: "The license you'll drive with. Both sides in one photo or PDF.",
  },
];

export const VERIFICATION_STATUS = {
  NONE: "none", // nothing uploaded yet
  PENDING: "pending", // uploaded, waiting for review
  VERIFIED: "verified",
  REJECTED: "rejected", // reviewed and turned down: upload a new one
};

export const VERIFICATION_LABEL = {
  none: "Not submitted",
  pending: "In review",
  verified: "Verified",
  rejected: "Action needed",
};

export const MAX_VERIFICATION_MB = 5;
export const VERIFICATION_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
