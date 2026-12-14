export const CATEGORIES = [
  { id: "identity", label: "Identity", hint: "Aadhaar, PAN, passport, voter ID" },
  { id: "education", label: "Education", hint: "Marksheets, certificates, degrees" },
  { id: "medical", label: "Medical", hint: "Reports, prescriptions, records" },
  { id: "financial", label: "Financial", hint: "Bank, tax, salary slips" },
  { id: "property", label: "Property", hint: "Deeds, rent agreements" },
  { id: "insurance", label: "Insurance", hint: "Health, life, vehicle policies" },
  { id: "vehicle", label: "Vehicle", hint: "RC, licence, PUC" },
  { id: "other", label: "Other", hint: "Anything else" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];

export const CATEGORY_IDS = CATEGORIES.map((c) => c.id) as CategoryId[];

export function categoryLabel(id: string) {
  if (id === "all") return "All categories";
  return CATEGORIES.find((c) => c.id === id)?.label ?? id;
}

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const ALLOWED_MIME = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
export const BUCKET = "documents";
/** How long a signed file link stays valid. */
export const SIGNED_URL_SECONDS = 60;
