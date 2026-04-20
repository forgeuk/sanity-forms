export const PRIVACY_POLICY_TOKEN = "{privacyPolicy}";
export const PRIVACY_POLICY_LINK_TEXT = "Privacy Policy";

export const DEFAULT_PRIVACY_CONSENT_LABEL =
  "I have read and agree to the {privacyPolicy}, and consent to my details being processed in relation to my submission.";
export const DEFAULT_MARKETING_OPTIN_LABEL =
  "I'd like to receive newsletters and marketing emails. I understand I can unsubscribe at any time.";

export type ConsentContent = {
  label?: string | null;
  helpText?: string | null;
};

export type FormConsentConfig = {
  privacy?: ConsentContent | null;
  marketing?: ConsentContent | null;
} | null;

export function getPrivacyConsentContent(consent?: FormConsentConfig) {
  return {
    label: consent?.privacy?.label?.trim() || DEFAULT_PRIVACY_CONSENT_LABEL,
    helpText: consent?.privacy?.helpText?.trim() || "",
  };
}

export function getMarketingOptinContent(consent?: FormConsentConfig) {
  return {
    label: consent?.marketing?.label?.trim() || DEFAULT_MARKETING_OPTIN_LABEL,
    helpText: consent?.marketing?.helpText?.trim() || "",
  };
}

export function isLegacyConsentField(name?: string | null) {
  return name === "privacy_consent" || name === "marketing_optin";
}

export function normalizeConsentPath(value?: string | null) {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}

export function coerceBoolean(value: unknown): boolean {
  return value === true || value === "true";
}
