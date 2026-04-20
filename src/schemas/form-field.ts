import { defineType, defineField } from "sanity";
import {
  ADDRESS_COUNTRY_OPTIONS,
  isAddressField,
} from "../shared/address";
import {
  PHONE_FORMAT_OPTIONS,
  isPhoneField,
} from "../shared/phone";

const PLACEHOLDER_TYPES = ["text", "textarea", "email", "select"];
const STRING_DEFAULT_TYPES = ["text", "textarea", "email", "select", "radio"];
const CHOICE_TYPES = ["select", "radio"];
const BOOLEAN_TYPES = ["checkbox", "switch"];
const RESERVED_FIELD_NAMES = [
  "email",
  "first_name",
  "last_name",
  "privacyConsent",
  "marketingOptIn",
];

const typeLabels: Record<string, string> = {
  text: "Text",
  textarea: "Paragraph",
  email: "Email",
  date: "Date",
  name: "Name",
  address: "Address",
  select: "Dropdown",
  radio: "Radio",
  checkbox: "Checkbox",
  switch: "Switch",
  slider: "Slider",
};

export const formFieldType = defineType({
  name: "formField",
  title: "Field",
  type: "object",
  groups: [
    { name: "content", title: "Content", default: true },
    { name: "validation", title: "Validation" },
    { name: "settings", title: "Settings" },
  ],
  fields: [
    defineField({
      name: "type",
      title: "Field type",
      type: "string",
      group: "settings",
      options: {
        list: [
          { title: "Single line text", value: "text" },
          { title: "Paragraph", value: "textarea" },
          { title: "Email", value: "email" },
          { title: "Date", value: "date" },
          { title: "Name", value: "name" },
          { title: "Address", value: "address" },
          { title: "Dropdown", value: "select" },
          { title: "Radio buttons", value: "radio" },
          { title: "Checkbox", value: "checkbox" },
          { title: "Switch", value: "switch" },
          { title: "Slider", value: "slider" },
        ],
        layout: "dropdown",
      },
      initialValue: "text",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "label",
      title: "Label",
      type: "string",
      group: "content",
      description: "Shown above (or next to) the input.",
      hidden: ({ parent }) => parent?.type === "name",
      validation: (Rule) =>
        Rule.custom((value, context) => {
          const parent = context.parent as { type?: string } | undefined;
          if (parent?.type === "name") return true;
          if (!value) return "Required";
          return true;
        }),
    }),
    defineField({
      name: "name",
      title: "Field name",
      description:
        "Internal name used in submissions. Click Generate to derive it from the label, or type your own.",
      type: "slug",
      group: "settings",
      options: {
        // `source` must be a function here because the slug lives inside
        // a nested object (formField → inside form.fields array). A plain
        // string source like "label" would resolve against the document
        // root (the form) rather than our parent formField.
        source: (_doc, context) => {
          const parent = context.parent as { label?: string } | undefined;
          return parent?.label ?? "";
        },
        slugify: (input: string) =>
          input
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "_")
            .replace(/^_+|_+$/g, ""),
      },
      // Email and name fields use fixed sub-keys internally and ignore this.
      hidden: ({ parent }) =>
        parent?.type === "email" ||
        parent?.type === "name" ||
        parent?.type === "address",
      validation: (Rule) =>
        Rule.custom((value, context) => {
          const parent = context.parent as { type?: string } | undefined;
          if (
            parent?.type === "email" ||
            parent?.type === "name" ||
            parent?.type === "address"
          ) {
            return true;
          }
          const current = (value as { current?: string } | undefined)?.current;
          if (!current) return "Required";
          if (!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(current)) {
            return "Must start with a letter and contain only letters, numbers and underscores";
          }
          if (RESERVED_FIELD_NAMES.includes(current)) {
            return "This field name is reserved by the forms system";
          }
          return true;
        }),
    }),
    defineField({
      name: "helpText",
      title: "Help text",
      description: "Optional hint shown below the input.",
      type: "string",
      group: "content",
    }),
    defineField({
      name: "placeholder",
      title: "Placeholder",
      type: "string",
      group: "content",
      hidden: ({ parent }) =>
        !parent?.type ||
        !PLACEHOLDER_TYPES.includes(parent.type) ||
        isPhoneField(parent) ||
        isAddressField(parent),
    }),
    defineField({
      name: "defaultCountry",
      title: "Default country",
      description:
        "Determines which country-specific address fields are shown.",
      type: "string",
      group: "content",
      initialValue: "uk",
      hidden: ({ parent }) => !isAddressField(parent),
      options: {
        list: ADDRESS_COUNTRY_OPTIONS.map((option) => ({
          title: option.title,
          value: option.value,
        })),
      },
    }),
    defineField({
      name: "phoneFormat",
      title: "Phone format",
      description:
        "Controls the example number shown as the placeholder for the preconfigured phone field.",
      type: "string",
      group: "content",
      initialValue: "international",
      hidden: ({ parent }) => !isPhoneField(parent),
      options: {
        list: PHONE_FORMAT_OPTIONS.map((option) => ({
          title: option.title,
          value: option.value,
        })),
        layout: "radio",
      },
    }),
    defineField({
      name: "defaultValue",
      title: "Default value",
      type: "string",
      group: "content",
      hidden: ({ parent }) =>
        !parent?.type || !STRING_DEFAULT_TYPES.includes(parent.type),
    }),
    defineField({
      name: "minDate",
      title: "Earliest date",
      type: "date",
      group: "content",
      hidden: ({ parent }) => parent?.type !== "date",
      validation: (Rule) =>
        Rule.custom((value, context) => {
          const parent = context.parent as
            | { type?: string; maxDate?: string }
            | undefined;
          if (parent?.type !== "date") return true;
          if (!value || !parent.maxDate) return true;
          if (value > parent.maxDate) {
            return "Earliest date must be on or before latest date";
          }
          return true;
        }),
    }),
    defineField({
      name: "maxDate",
      title: "Latest date",
      type: "date",
      group: "content",
      hidden: ({ parent }) => parent?.type !== "date",
      validation: (Rule) =>
        Rule.custom((value, context) => {
          const parent = context.parent as
            | { type?: string; minDate?: string }
            | undefined;
          if (parent?.type !== "date") return true;
          if (!value || !parent.minDate) return true;
          if (value < parent.minDate) {
            return "Latest date must be on or after earliest date";
          }
          return true;
        }),
    }),
    defineField({
      name: "defaultChecked",
      title: "Checked by default",
      type: "boolean",
      initialValue: false,
      group: "content",
      hidden: ({ parent }) =>
        !parent?.type || !BOOLEAN_TYPES.includes(parent.type),
    }),
    defineField({
      name: "required",
      title: "Required",
      type: "boolean",
      initialValue: false,
      group: "validation",
      hidden: ({ parent }) => parent?.type === "slider",
      description:
        "Visitors must fill this field in before the form can be submitted.",
    }),
    defineField({
      name: "customValidationMessage",
      title: "Custom error message",
      description:
        'Shown to the visitor when they try to submit without filling this field. Defaults to "Required" if blank.',
      type: "string",
      group: "validation",
      hidden: ({ parent }) =>
        parent?.type === "slider" || !parent?.required,
    }),
    defineField({
      name: "choices",
      title: "Choices",
      description: "Options shown to the visitor.",
      type: "array",
      group: "content",
      hidden: ({ parent }) =>
        !parent?.type || !CHOICE_TYPES.includes(parent.type),
      validation: (Rule) =>
        Rule.custom((choices, context) => {
          const parent = context.parent as { type?: string } | undefined;
          if (!parent?.type || !CHOICE_TYPES.includes(parent.type)) return true;
          if (!Array.isArray(choices) || choices.length === 0) {
            return "Add at least one choice";
          }
          return true;
        }),
      of: [
        {
          type: "object",
          fields: [
            defineField({
              name: "label",
              title: "Label",
              description: "Shown to the visitor.",
              type: "string",
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: "value",
              title: "Value",
              description: "Stored in the submission.",
              type: "string",
              validation: (Rule) => Rule.required(),
            }),
          ],
          preview: {
            select: { title: "label", subtitle: "value" },
          },
        },
      ],
    }),
    defineField({
      name: "sliderMin",
      title: "Minimum",
      type: "number",
      initialValue: 0,
      group: "content",
      hidden: ({ parent }) => parent?.type !== "slider",
      validation: (Rule) =>
        Rule.custom((value, context) => {
          const parent = context.parent as { type?: string } | undefined;
          if (parent?.type !== "slider") return true;
          if (value === undefined || value === null) return "Required";
          return true;
        }),
    }),
    defineField({
      name: "sliderMax",
      title: "Maximum",
      type: "number",
      initialValue: 100,
      group: "content",
      hidden: ({ parent }) => parent?.type !== "slider",
      validation: (Rule) =>
        Rule.custom((value, context) => {
          const parent = context.parent as
            | { type?: string; sliderMin?: number }
            | undefined;
          if (parent?.type !== "slider") return true;
          if (value === undefined || value === null) return "Required";
          if (
            typeof parent.sliderMin === "number" &&
            value <= parent.sliderMin
          ) {
            return "Maximum must be greater than minimum";
          }
          return true;
        }),
    }),
    defineField({
      name: "sliderStep",
      title: "Step",
      type: "number",
      initialValue: 1,
      group: "content",
      hidden: ({ parent }) => parent?.type !== "slider",
      validation: (Rule) =>
        Rule.custom((value, context) => {
          const parent = context.parent as { type?: string } | undefined;
          if (parent?.type !== "slider") return true;
          if (value === undefined || value === null) return "Required";
          if (typeof value === "number" && value <= 0) {
            return "Step must be greater than zero";
          }
          return true;
        }),
    }),
    defineField({
      name: "sliderDefault",
      title: "Default value",
      type: "number",
      group: "content",
      hidden: ({ parent }) => parent?.type !== "slider",
      validation: (Rule) =>
        Rule.custom((value, context) => {
          const parent = context.parent as
            | { type?: string; sliderMin?: number; sliderMax?: number }
            | undefined;
          if (parent?.type !== "slider") return true;
          if (value === undefined || value === null) return true;
          if (
            typeof parent.sliderMin === "number" &&
            value < parent.sliderMin
          ) {
            return "Default must be at least the minimum";
          }
          if (
            typeof parent.sliderMax === "number" &&
            value > parent.sliderMax
          ) {
            return "Default must be at most the maximum";
          }
          return true;
        }),
    }),
  ],
  preview: {
    select: { label: "label", name: "name", type: "type" },
    prepare: ({ label, name, type }) => ({
      title:
        type === "name"
          ? "Name (first + last)"
          : label || name || "Untitled field",
      subtitle: (type && typeLabels[type]) ?? "Text",
    }),
  },
});
