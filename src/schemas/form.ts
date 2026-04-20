import { ComposeIcon } from "@sanity/icons";
import { defineType, defineField, defineArrayMember } from "sanity";
import {
  DEFAULT_MARKETING_OPTIN_LABEL,
  DEFAULT_PRIVACY_CONSENT_LABEL,
} from "../shared/consent";

// Shared portable-text configuration used for both the on-page confirmation
// message and the email body sent to the submitter.
const richTextMember = defineArrayMember({
  type: "block",
  styles: [
    { title: "Normal", value: "normal" },
    { title: "Heading 2", value: "h2" },
    { title: "Heading 3", value: "h3" },
    { title: "Heading 4", value: "h4" },
    { title: "Heading 5", value: "h5" },
    { title: "Heading 6", value: "h6" },
  ],
  lists: [
    { title: "Bullet", value: "bullet" },
    { title: "Numbered", value: "number" },
  ],
  marks: {
    decorators: [
      { title: "Strong", value: "strong" },
      { title: "Emphasis", value: "em" },
      { title: "Underline", value: "underline" },
      { title: "Strike", value: "strike-through" },
      { title: "Code", value: "code" },
    ],
    annotations: [
      {
        name: "link",
        type: "object",
        title: "Link",
        fields: [
          defineField({
            name: "href",
            title: "URL",
            type: "url",
            validation: (Rule) =>
              Rule.uri({
                allowRelative: true,
                scheme: ["http", "https", "mailto", "tel"],
              }),
          }),
        ],
      },
    ],
  },
});

export function createFormType() {
  return defineType({
    name: "form",
    title: "Forms",
    type: "document",
    icon: ComposeIcon,
    initialValue: {
      consent: {
        privacy: {
          label: DEFAULT_PRIVACY_CONSENT_LABEL,
          helpText: "",
        },
        marketing: {
          label: DEFAULT_MARKETING_OPTIN_LABEL,
          helpText: "",
        },
      },
    },
    groups: [
      { name: "fields", title: "Fields", default: true },
      { name: "consent", title: "Consent" },
      { name: "confirmation", title: "Confirmations" },
      { name: "notifications", title: "Notifications" },
    ],
    fields: [
    defineField({
      name: "title",
      title: "Form name",
      description: "Internal name — visitors won't see this.",
      type: "string",
      validation: (Rule) => Rule.required(),
      group: "fields",
    }),
    defineField({
      name: "submitButtonText",
      title: "Submit button text",
      description: 'Shown on the form submit button. Defaults to "Submit".',
      type: "string",
      initialValue: "Submit",
      group: "fields",
    }),
    defineField({
      name: "fields",
      title: "Fields",
      type: "array",
      of: [
        // Plain field types. Each alias of `formField` pre-fills only the
        // `type` discriminator so the editor gets a blank field of that
        // shape to configure themselves.
        defineArrayMember({
          type: "formField",
          name: "formFieldText",
          title: "Single line text",
          initialValue: { type: "text" },
        }),
        defineArrayMember({
          type: "formField",
          name: "formFieldTextarea",
          title: "Paragraph",
          initialValue: { type: "textarea" },
        }),
        defineArrayMember({
          type: "formField",
          name: "formFieldEmail",
          title: "Email",
          initialValue: { type: "email" },
        }),
        defineArrayMember({
          type: "formField",
          name: "formFieldDate",
          title: "Date",
          initialValue: { type: "date" },
        }),
        defineArrayMember({
          type: "formField",
          name: "formFieldName",
          title: "Name",
          initialValue: { type: "name" },
        }),
        defineArrayMember({
          type: "formField",
          name: "formFieldAddress",
          title: "Address",
          initialValue: {
            type: "address",
            label: "Address",
            defaultCountry: "uk",
            required: false,
          },
        }),
        defineArrayMember({
          type: "formField",
          name: "formFieldSelect",
          title: "Dropdown",
          initialValue: { type: "select" },
        }),
        defineArrayMember({
          type: "formField",
          name: "formFieldRadio",
          title: "Radio buttons",
          initialValue: { type: "radio" },
        }),
        defineArrayMember({
          type: "formField",
          name: "formFieldCheckbox",
          title: "Checkbox",
          initialValue: { type: "checkbox" },
        }),
        defineArrayMember({
          type: "formField",
          name: "formFieldSwitch",
          title: "Switch",
          initialValue: { type: "switch" },
        }),
        defineArrayMember({
          type: "formField",
          name: "formFieldSlider",
          title: "Slider",
          initialValue: { type: "slider" },
        }),
        // Preconfigured field variants. Each pre-fills a set of values so
        // the editor drops in a ready-to-use field for a specific purpose.
        defineArrayMember({
          type: "formField",
          name: "formFieldPhone",
          title: "Phone number",
          initialValue: {
            type: "text",
            label: "Phone number",
            name: { _type: "slug", current: "phone_number" },
            phoneFormat: "international",
            required: false,
          },
        }),
      ],
      options: {
        insertMenu: {
          views: [{ name: "list" }],
          groups: [
            {
              name: "plain",
              title: "Plain",
              of: [
                "formFieldText",
                "formFieldTextarea",
                "formFieldEmail",
                "formFieldDate",
                "formFieldSelect",
                "formFieldRadio",
                "formFieldCheckbox",
                "formFieldSwitch",
                "formFieldSlider",
              ],
            },
            {
              name: "preconfigured",
              title: "Preconfigured",
              of: [
                "formFieldName",
                "formFieldAddress",
                "formFieldPhone",
              ],
            },
          ],
        },
      },
      validation: (Rule) =>
        Rule.required()
          .min(1)
          .custom((fields) => {
            if (!Array.isArray(fields)) return true;
            const emailCount = fields.filter(
              (f) => (f as { type?: string }).type === "email",
            ).length;
            if (emailCount > 1) {
              return "Only one email field is allowed per form";
            }
            const nameCount = fields.filter(
              (f) => (f as { type?: string }).type === "name",
            ).length;
            if (nameCount > 1) {
              return "Only one name field is allowed per form";
            }
            return true;
          }),
      group: "fields",
    }),
    defineField({
      name: "consent",
      title: "Consent copy",
      description:
        "These consent checkboxes are always shown automatically after the form fields. Editors can update the wording here, but cannot remove the controls.",
      type: "object",
      group: "consent",
      initialValue: {
        privacy: {
          label: DEFAULT_PRIVACY_CONSENT_LABEL,
          helpText: "",
        },
        marketing: {
          label: DEFAULT_MARKETING_OPTIN_LABEL,
          helpText: "",
        },
      },
      options: { collapsible: false },
      fields: [
        defineField({
          name: "privacy",
          title: "Privacy consent",
          type: "object",
          initialValue: {
            label: DEFAULT_PRIVACY_CONSENT_LABEL,
            helpText: "",
          },
          options: { collapsible: false },
          fields: [
            defineField({
              name: "label",
              title: "Label",
              description:
                "Supports the {privacyPolicy} token, which links to Forms settings → Privacy policy page.",
              type: "string",
              initialValue: DEFAULT_PRIVACY_CONSENT_LABEL,
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: "helpText",
              title: "Help text",
              type: "string",
            }),
          ],
        }),
        defineField({
          name: "marketing",
          title: "Marketing opt-in",
          type: "object",
          initialValue: {
            label: DEFAULT_MARKETING_OPTIN_LABEL,
            helpText: "",
          },
          options: { collapsible: false },
          fields: [
            defineField({
              name: "label",
              title: "Label",
              type: "string",
              initialValue: DEFAULT_MARKETING_OPTIN_LABEL,
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: "helpText",
              title: "Help text",
              type: "string",
            }),
          ],
        }),
      ],
    }),
    defineField({
      name: "confirmation",
      title: "Confirmation",
      type: "object",
      group: "confirmation",
      options: { collapsible: false },
      fields: [
        defineField({
          name: "type",
          title: "What happens after submit",
          type: "string",
          options: {
            list: [
              { title: "Show a message", value: "message" },
              { title: "Redirect to a URL", value: "redirect" },
            ],
            layout: "radio",
          },
          initialValue: "message",
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: "message",
          title: "Confirmation message",
          description: "Shown to the visitor after a successful submission.",
          type: "array",
          hidden: ({ parent }) => parent?.type !== "message",
          of: [richTextMember],
        }),
        defineField({
          name: "redirectUrl",
          title: "Redirect URL",
          type: "url",
          hidden: ({ parent }) => parent?.type !== "redirect",
          validation: (Rule) =>
            Rule.custom((value, context) => {
              const parent = context.parent as { type?: string } | undefined;
              if (parent?.type === "redirect" && !value) {
                return "A redirect URL is required";
              }
              return true;
            }),
        }),
      ],
    }),
    defineField({
      name: "emailToSubmitter",
      title: "Email confirmation to submitter",
      description:
        "Add an Email field to the form to enable this. Uses the submitter's email address as the destination.",
      type: "object",
      group: "confirmation",
      options: { collapsible: false },
      validation: (Rule) =>
        Rule.custom((value, context) => {
          const enabled = (value as { enabled?: boolean } | undefined)?.enabled;
          if (!enabled) return true;
          const doc = context.document as
            | { fields?: Array<{ type?: string }> }
            | undefined;
          const hasEmailField = doc?.fields?.some((f) => f.type === "email");
          if (!hasEmailField) {
            return "Add an Email field to the form before enabling the submitter email";
          }
          return true;
        }),
      fields: [
        defineField({
          name: "enabled",
          title: "Send a confirmation email to the submitter",
          type: "boolean",
          initialValue: false,
        }),
        defineField({
          name: "subject",
          title: "Subject",
          type: "string",
          initialValue: "Thanks for your submission",
          hidden: ({ parent }) => !parent?.enabled,
        }),
        defineField({
          name: "body",
          title: "Email body",
          description: "The content sent to the submitter.",
          type: "array",
          hidden: ({ parent }) => !parent?.enabled,
          of: [richTextMember],
        }),
      ],
    }),
    defineField({
      name: "notifications",
      title: "Email notifications",
      type: "object",
      group: "notifications",
      options: { collapsible: false },
      fields: [
        defineField({
          name: "enabled",
          title: "Send an email when the form is submitted",
          type: "boolean",
          initialValue: true,
        }),
        defineField({
          name: "recipients",
          title: "Send to",
          description: "One or more email addresses.",
          type: "array",
          of: [{ type: "string" }],
          hidden: ({ parent }) => !parent?.enabled,
          validation: (Rule) =>
            Rule.custom((value, context) => {
              const parent = context.parent as
                | { enabled?: boolean }
                | undefined;
              if (!parent?.enabled) return true;
              if (!value || (value as unknown[]).length === 0) {
                return "Add at least one recipient email";
              }
              return true;
            }),
        }),
        defineField({
          name: "subject",
          title: "Subject line",
          description: "Use {{formName}} to insert the form name.",
          type: "string",
          initialValue: "New submission: {{formName}}",
          hidden: ({ parent }) => !parent?.enabled,
        }),
      ],
    }),
    ],
    preview: {
      select: { title: "title" },
    },
  });
}

export const formType = createFormType();
