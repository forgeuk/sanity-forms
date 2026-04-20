import { randomUUID } from "node:crypto";
import { createClient } from "next-sanity";
import { after } from "next/server";
import { toHTML } from "@portabletext/to-html";
import type { PortableTextBlock } from "@portabletext/types";
import { Resend } from "resend";
import {
  getAddressFieldsForCountry,
  normalizeAddressCountry,
} from "../shared/address";
import {
  coerceBoolean,
  getMarketingOptinContent,
  getPrivacyConsentContent,
  normalizeConsentPath,
} from "../shared/consent";
import { formatDateForDisplay, parseDateValue } from "../shared/date";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Minimum time between a form mounting client-side and its submission being
// accepted. Anything faster is almost certainly a bot auto-POSTing after
// scraping the page. 1500ms is comfortably under any human fill time even for
// one-field forms.
const MIN_FORM_FILL_MS = 1500;

type FormFieldChoice = {
  label: string;
  value: string;
};

type FormFieldDefinition = {
  _key: string;
  name?: string;
  label: string;
  type: string;
  required?: boolean;
  customValidationMessage?: string | null;
  defaultCountry?: string | null;
  minDate?: string | null;
  maxDate?: string | null;
  choices?: FormFieldChoice[] | null;
  sliderMin?: number | null;
  sliderMax?: number | null;
  sliderStep?: number | null;
};

type NotificationsConfig = {
  enabled?: boolean;
  recipients?: string[];
  subject?: string;
} | null;

type EmailToSubmitterConfig = {
  enabled?: boolean;
  subject?: string;
  body?: PortableTextBlock[];
} | null;

type FormDocument = {
  _id: string;
  title: string;
  consent?: {
    privacy?: {
      label?: string | null;
      helpText?: string | null;
    } | null;
    marketing?: {
      label?: string | null;
      helpText?: string | null;
    } | null;
  } | null;
  fields: FormFieldDefinition[] | null;
  notifications: NotificationsConfig;
  emailToSubmitter: EmailToSubmitterConfig;
  privacyPolicyPath?: string | null;
};

type SubmissionEntry = {
  _key: string;
  label: string;
  name: string;
  value: string;
};

export type SubmitHandlerOptions = {
  projectId: string;
  dataset: string;
  apiVersion: string;
  /** A token with write access to the dataset. */
  token: string | undefined;
  /**
   * Optional Resend config. When present, the handler will send notification
   * and/or submitter confirmation emails based on the form's settings. When
   * omitted, the handler still saves submissions but skips emails.
   */
  resend?: {
    apiKey: string | undefined;
    /** A verified "From" address, e.g. "Forms <forms@example.com>". */
    from: string;
  };
};

/**
 * Factory that returns a Next.js App Router POST handler for form submissions.
 *
 * Expects a JSON body of the shape:
 * ```json
 * { "formId": "<form document _id>", "data": { "<fieldName>": "<value>" } }
 * ```
 *
 * Usage:
 * ```ts
 * // app/api/forms/submit/route.ts
 * import { createSubmitHandler } from "@/plugins/forms/server";
 * import { apiVersion, dataset, projectId } from "@/sanity/env";
 *
 * export const POST = createSubmitHandler({
 *   projectId,
 *   dataset,
 *   apiVersion,
 *   token: process.env.SANITY_API_WRITE_TOKEN,
 *   resend: {
 *     apiKey: process.env.RESEND_API_KEY,
 *     from: "Forms <forms@example.com>",
 *   },
 * });
 * ```
 */
export function createSubmitHandler(options: SubmitHandlerOptions) {
  const client = createClient({
    projectId: options.projectId,
    dataset: options.dataset,
    apiVersion: options.apiVersion,
    useCdn: false,
    token: options.token,
  });

  return async function POST(request: Request) {
    if (!options.token) {
      return Response.json(
        { error: "Form submissions are not configured on the server" },
        { status: 500 },
      );
    }

    let payload: {
      formId?: unknown;
      data?: unknown;
      _hp_website?: unknown;
      _loadedAt?: unknown;
    };
    try {
      payload = await request.json();
    } catch {
      return Response.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    // Bot trap: honeypot field. Humans can't see the hidden field so it's
    // always empty; bots fill every input they find. Any truthy value here
    // means the request is spam — return silent success so the bot doesn't
    // learn the trap exists and try a different approach.
    if (
      typeof payload._hp_website === "string" &&
      payload._hp_website.trim() !== ""
    ) {
      console.warn("[forms] Honeypot triggered — dropping submission");
      return Response.json({ success: true });
    }

    // Bot trap: minimum fill duration. If the submission arrives faster than
    // MIN_FORM_FILL_MS after the form mounted client-side, it's very likely
    // an auto-POST. Same silent-success treatment.
    const loadedAt =
      typeof payload._loadedAt === "number" ? payload._loadedAt : null;
    if (loadedAt === null || Date.now() - loadedAt < MIN_FORM_FILL_MS) {
      console.warn(
        "[forms] Submission arrived too fast — dropping as suspected bot",
      );
      return Response.json({ success: true });
    }

    const formId =
      typeof payload.formId === "string" ? payload.formId : null;
    const data =
      payload.data && typeof payload.data === "object" && !Array.isArray(payload.data)
        ? (payload.data as Record<string, unknown>)
        : null;

    if (!formId || !data) {
      return Response.json(
        { error: "Missing formId or data" },
        { status: 400 },
      );
    }

    const form = await client.fetch<FormDocument | null>(
      `*[_type == "form" && _id == $formId][0]{
        _id,
        title,
        consent,
        fields[]{
          _key,
          "name": name.current,
          label,
          type,
          required,
          customValidationMessage,
          defaultCountry,
          minDate,
          maxDate,
          choices[]{label, value},
          sliderMin,
          sliderMax,
          sliderStep
        },
        notifications,
        emailToSubmitter,
        "privacyPolicyPath": *[_type == "formsSettings"][0].privacyPolicy->slug.current
      }`,
      { formId },
    );

    if (!form) {
      return Response.json({ error: "Form not found" }, { status: 404 });
    }

    const submissionData: SubmissionEntry[] = [];
    const privacyConsentAccepted = coerceBoolean(data.privacyConsent);
    const marketingOptIn = coerceBoolean(data.marketingOptIn);
    const privacyConsent = getPrivacyConsentContent(form.consent);
    const marketingConsent = getMarketingOptinContent(form.consent);

    for (const field of form.fields ?? []) {
      const requiredMessage =
        field.customValidationMessage?.trim() || "Required";

      // Composite "name" field: read first + last sub-values from the
      // payload, validate each, and push two separate submission entries.
      if (field.type === "name") {
        const firstRaw = data.first_name;
        const lastRaw = data.last_name;
        const firstValue =
          firstRaw == null ? "" : String(firstRaw).trim();
        const lastValue = lastRaw == null ? "" : String(lastRaw).trim();

        if (field.required) {
          if (!firstValue || !lastValue) {
            return Response.json(
              { error: requiredMessage },
              { status: 400 },
            );
          }
        }

        submissionData.push(
          {
            _key: randomUUID(),
            label: "First name",
            name: "first_name",
            value: firstValue,
          },
          {
            _key: randomUUID(),
            label: "Last name",
            name: "last_name",
            value: lastValue,
          },
        );
        continue;
      }

      if (field.type === "address") {
        const selectedCountry = normalizeAddressCountry(field.defaultCountry);

        const addressFields = getAddressFieldsForCountry(selectedCountry);

        for (const addressField of addressFields) {
          const key = `${addressField.key}__${field._key}`;
          const raw = data[key];
          const value = raw == null ? "" : String(raw);
          const trimmed = value.trim();

          if (field.required && addressField.required && !trimmed) {
            return Response.json({ error: "Required" }, { status: 400 });
          }

          submissionData.push({
            _key: randomUUID(),
            label: addressField.label,
            name: key,
            value,
          });
        }

        continue;
      }

      const key =
        field.type === "email" ? "email" : (field.name ?? "");

      if (!key) {
        return Response.json(
          { error: `Field "${field.label}" is missing an internal name` },
          { status: 400 },
        );
      }

      const raw = data[key];
      const value = raw == null ? "" : String(raw);
      const trimmed = value.trim();
      const isBoolean =
        field.type === "checkbox" || field.type === "switch";
      const isChoice = field.type === "select" || field.type === "radio";

      // Required handling — differs per type.
      if (field.required) {
        if (isBoolean && trimmed !== "true") {
          return Response.json(
            { error: requiredMessage },
            { status: 400 },
          );
        }
        if (!isBoolean && field.type !== "slider" && !trimmed) {
          return Response.json(
            { error: requiredMessage },
            { status: 400 },
          );
        }
      }

      if (field.type === "email" && trimmed && !EMAIL_REGEX.test(trimmed)) {
        return Response.json(
          { error: `"${field.label}" must be a valid email` },
          { status: 400 },
        );
      }

      if (field.type === "date" && trimmed) {
        if (!parseDateValue(trimmed)) {
          return Response.json(
            { error: `"${field.label}" must be a valid date` },
            { status: 400 },
          );
        }
        if (field.minDate && trimmed < field.minDate) {
          return Response.json(
            {
              error: `"${field.label}" must be on or after ${formatDateForDisplay(field.minDate)}`,
            },
            { status: 400 },
          );
        }
        if (field.maxDate && trimmed > field.maxDate) {
          return Response.json(
            {
              error: `"${field.label}" must be on or before ${formatDateForDisplay(field.maxDate)}`,
            },
            { status: 400 },
          );
        }
      }

      if (isChoice && trimmed) {
        const allowed = (field.choices ?? []).map((choice) => choice.value);
        if (!allowed.includes(trimmed)) {
          return Response.json(
            { error: `"${field.label}" has an invalid selection` },
            { status: 400 },
          );
        }
      }

      if (isBoolean && trimmed && trimmed !== "true" && trimmed !== "false") {
        return Response.json(
          { error: `"${field.label}" must be true or false` },
          { status: 400 },
        );
      }

      if (field.type === "slider") {
        const parsed = Number(trimmed);
        if (!Number.isFinite(parsed)) {
          return Response.json(
            { error: `"${field.label}" must be a number` },
            { status: 400 },
          );
        }
        if (
          typeof field.sliderMin === "number" &&
          parsed < field.sliderMin
        ) {
          return Response.json(
            { error: `"${field.label}" must be at least ${field.sliderMin}` },
            { status: 400 },
          );
        }
        if (
          typeof field.sliderMax === "number" &&
          parsed > field.sliderMax
        ) {
          return Response.json(
            { error: `"${field.label}" must be at most ${field.sliderMax}` },
            { status: 400 },
          );
        }
      }

      submissionData.push({
        _key: randomUUID(),
        label: field.label,
        name: key,
        value,
      });
    }

    if (!privacyConsentAccepted) {
      return Response.json({ error: "Required" }, { status: 400 });
    }

    const consentCapturedAt = new Date().toISOString();

    try {
      await client.create(
        {
          _type: "formSubmission",
          form: { _type: "reference", _ref: form._id },
          submittedAt: consentCapturedAt,
          consentCapturedAt,
          privacyConsentAccepted,
          marketingOptIn,
          privacyPolicyPath: normalizeConsentPath(form.privacyPolicyPath),
          privacyConsentLabelSnapshot: privacyConsent.label,
          marketingOptInLabelSnapshot: marketingConsent.label,
          data: submissionData,
        },
        { autoGenerateArrayKeys: true },
      );
    } catch (error) {
      console.error("Failed to create form submission:", error);
      return Response.json(
        { error: "Unable to save submission" },
        { status: 500 },
      );
    }

    // Fire emails after the response is sent so the visitor doesn't wait on
    // the mail provider. Any errors are logged — they never affect the
    // response the visitor sees.
    after(() => sendEmails({ form, submissionData, resend: options.resend }));

    return Response.json({ success: true });
  };
}

async function sendEmails({
  form,
  submissionData,
  resend,
}: {
  form: FormDocument;
  submissionData: SubmissionEntry[];
  resend: SubmitHandlerOptions["resend"];
}) {
  const notifications = form.notifications;
  const emailToSubmitter = form.emailToSubmitter;

  const wantsAdminEmail =
    !!notifications?.enabled &&
    !!notifications.recipients &&
    notifications.recipients.length > 0;

  const wantsSubmitterEmail =
    !!emailToSubmitter?.enabled &&
    !!emailToSubmitter.body &&
    emailToSubmitter.body.length > 0;

  if (!wantsAdminEmail && !wantsSubmitterEmail) {
    return;
  }

  if (!resend?.apiKey) {
    console.warn(
      "[forms-plugin] Email sending requested but Resend is not configured. Set resend.apiKey in createSubmitHandler options.",
    );
    return;
  }

  const client = new Resend(resend.apiKey);

  if (wantsAdminEmail) {
    const subject = (
      notifications?.subject ?? "New submission: {{formName}}"
    ).replaceAll("{{formName}}", form.title);

    try {
      await client.emails.send({
        from: resend.from,
        to: notifications!.recipients!,
        subject,
        html: buildAdminEmailHtml(form.title, submissionData),
      });
    } catch (error) {
      console.error(
        "[forms-plugin] Failed to send admin notification email:",
        error,
      );
    }
  }

  if (wantsSubmitterEmail) {
    const submitterEmail = submissionData.find(
      (entry) => entry.name === "email",
    )?.value;

    if (!submitterEmail) {
      console.warn(
        "[forms-plugin] Submitter email requested but the submission has no email field value.",
      );
    } else {
      try {
        await client.emails.send({
          from: resend.from,
          to: submitterEmail,
          subject:
            emailToSubmitter?.subject ?? "Thanks for your submission",
          html: toHTML(emailToSubmitter!.body!),
        });
      } catch (error) {
        console.error(
          "[forms-plugin] Failed to send submitter confirmation email:",
          error,
        );
      }
    }
  }
}

function buildAdminEmailHtml(
  formTitle: string,
  submissionData: SubmissionEntry[],
): string {
  const rows = submissionData
    .map((entry) => {
      const labelCell = `<td style="padding:10px 14px;border:1px solid #e5e5e5;background:#fafafa;vertical-align:top;"><strong>${escapeHtml(entry.label)}</strong></td>`;
      const valueCell = `<td style="padding:10px 14px;border:1px solid #e5e5e5;white-space:pre-wrap;">${escapeHtml(entry.value || "—")}</td>`;
      return `<tr>${labelCell}${valueCell}</tr>`;
    })
    .join("");

  return `<!doctype html>
<html>
  <body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#222;padding:24px;">
    <div style="max-width:600px;margin:0 auto;">
      <h2 style="margin:0 0 16px;font-size:18px;">New submission — ${escapeHtml(formTitle)}</h2>
      <table style="border-collapse:collapse;width:100%;font-size:14px;">
        <tbody>${rows}</tbody>
      </table>
    </div>
  </body>
</html>`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
