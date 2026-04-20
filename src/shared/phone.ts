export const PHONE_FORMAT_OPTIONS = [
  { title: "International", value: "international" },
  { title: "UK", value: "uk" },
  { title: "US", value: "us" },
] as const;

export type PhoneFormat = (typeof PHONE_FORMAT_OPTIONS)[number]["value"];

export const PHONE_FORMAT_PLACEHOLDERS: Record<PhoneFormat, string> = {
  international: "+44 20 7123 4567",
  uk: "07123 456789",
  us: "(555) 123-4567",
};

export function isPhoneField(parent: {
  type?: string | null;
  name?: { current?: string } | string | null;
  label?: string | null;
} | null | undefined) {
  const currentName =
    typeof parent?.name === "string" ? parent.name : parent?.name?.current;
  const normalizedLabel = parent?.label?.trim().toLowerCase();
  return (
    parent?.type === "text" &&
    (currentName === "phone" ||
      currentName === "phone_number" ||
      normalizedLabel === "phone" ||
      normalizedLabel === "phone number")
  );
}

export function getPhonePlaceholder(format?: string | null) {
  if (!format) return PHONE_FORMAT_PLACEHOLDERS.international;
  return (
    PHONE_FORMAT_PLACEHOLDERS[format as PhoneFormat] ??
    PHONE_FORMAT_PLACEHOLDERS.international
  );
}
