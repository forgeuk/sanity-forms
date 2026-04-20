export const ADDRESS_COUNTRY_OPTIONS = [
  { title: "United Kingdom", value: "uk" },
  { title: "United States", value: "us" },
] as const;

export type AddressCountry = (typeof ADDRESS_COUNTRY_OPTIONS)[number]["value"];

export const ADDRESS_COUNTRY_TITLES: Record<AddressCountry, string> = {
  uk: "United Kingdom",
  us: "United States",
};

export type AddressCountryMode = "fixed" | "select";

export type AddressFieldKey =
  | "country"
  | "address_line_1"
  | "town_city"
  | "county"
  | "postcode"
  | "city"
  | "state"
  | "zip_code";

export type AddressSubfieldDefinition = {
  key: AddressFieldKey;
  label: string;
  placeholder?: string;
  required: boolean;
};

export const ADDRESS_COUNTRY_FIELDS: Record<
  AddressCountry,
  AddressSubfieldDefinition[]
> = {
  uk: [
    {
      key: "address_line_1",
      label: "Street Address",
      placeholder: "123 Main St",
      required: true,
    },
    {
      key: "town_city",
      label: "Town / City",
      placeholder: "Town / City",
      required: true,
    },
    {
      key: "county",
      label: "County",
      placeholder: "County",
      required: false,
    },
    {
      key: "postcode",
      label: "Postcode",
      placeholder: "Postcode",
      required: true,
    },
  ],
  us: [
    {
      key: "address_line_1",
      label: "Street Address",
      placeholder: "123 Main St",
      required: true,
    },
    {
      key: "city",
      label: "City",
      placeholder: "Los Angeles",
      required: true,
    },
    {
      key: "state",
      label: "State",
      placeholder: "California",
      required: true,
    },
    {
      key: "zip_code",
      label: "Postal Code",
      placeholder: "90502",
      required: true,
    },
  ],
};

export function isAddressField(parent: {
  type?: string | null;
} | null | undefined) {
  return parent?.type === "address";
}

export function normalizeAddressCountry(
  value?: string | null,
): AddressCountry {
  return value === "us" ? "us" : "uk";
}

export function normalizeAddressCountryMode(
  value?: string | null,
): AddressCountryMode {
  return value === "select" ? "select" : "fixed";
}

export function getAddressFieldsForCountry(country?: string | null) {
  return ADDRESS_COUNTRY_FIELDS[normalizeAddressCountry(country)];
}
