import { EnvelopeIcon } from "@sanity/icons";
import { defineType, defineField } from "sanity";

export const formSubmissionType = defineType({
  name: "formSubmission",
  title: "Submissions",
  type: "document",
  icon: EnvelopeIcon,
  fields: [
    defineField({
      name: "form",
      title: "Form",
      type: "reference",
      to: [{ type: "form" }],
      readOnly: true,
    }),
    defineField({
      name: "submittedAt",
      title: "Submitted at",
      type: "datetime",
      readOnly: true,
    }),
    defineField({
      name: "privacyConsentAccepted",
      title: "Privacy consent accepted",
      type: "boolean",
      readOnly: true,
    }),
    defineField({
      name: "marketingOptIn",
      title: "Marketing opt-in",
      type: "boolean",
      readOnly: true,
    }),
    defineField({
      name: "consentCapturedAt",
      title: "Consent captured at",
      type: "datetime",
      readOnly: true,
    }),
    defineField({
      name: "privacyPolicyPath",
      title: "Privacy policy path",
      type: "string",
      readOnly: true,
    }),
    defineField({
      name: "privacyConsentLabelSnapshot",
      title: "Privacy consent label snapshot",
      type: "text",
      readOnly: true,
    }),
    defineField({
      name: "marketingOptInLabelSnapshot",
      title: "Marketing opt-in label snapshot",
      type: "text",
      readOnly: true,
    }),
    defineField({
      name: "data",
      title: "Submission data",
      type: "array",
      readOnly: true,
      of: [
        {
          type: "object",
          fields: [
            defineField({ name: "label", title: "Label", type: "string" }),
            defineField({ name: "name", title: "Field name", type: "string" }),
            defineField({ name: "value", title: "Value", type: "text" }),
          ],
          preview: {
            select: { title: "label", subtitle: "value" },
          },
        },
      ],
    }),
  ],
  orderings: [
    {
      title: "Newest first",
      name: "submittedAtDesc",
      by: [{ field: "submittedAt", direction: "desc" }],
    },
  ],
  preview: {
    select: {
      formTitle: "form.title",
      submittedAt: "submittedAt",
      privacyConsentAccepted: "privacyConsentAccepted",
      marketingOptIn: "marketingOptIn",
    },
    prepare: ({ formTitle, submittedAt, privacyConsentAccepted, marketingOptIn }) => {
      const date = submittedAt
        ? new Date(submittedAt).toLocaleString()
        : "Unknown time";
      const privacyLabel =
        typeof privacyConsentAccepted === "boolean"
          ? `Privacy: ${privacyConsentAccepted ? "Yes" : "No"}`
          : "Privacy: Unknown";
      const marketingLabel =
        typeof marketingOptIn === "boolean"
          ? `Marketing: ${marketingOptIn ? "Opted in" : "Not opted in"}`
          : "Marketing: Unknown";
      return {
        title: formTitle || "Submission",
        subtitle: `${date} · ${privacyLabel} · ${marketingLabel}`,
      };
    },
  },
});
