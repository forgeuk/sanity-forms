"use client";

import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { TypedObject } from "@portabletext/types";
import { z } from "zod";
import { PortableText, type PortableTextComponents } from "next-sanity";
import { CalendarIcon } from "lucide-react";
import type { Matcher } from "react-day-picker";

import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "../components/ui/field";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { Calendar } from "../components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "../components/ui/popover";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "../components/ui/input-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Checkbox } from "../components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "../components/ui/radio-group";
import { Switch } from "../components/ui/switch";
import { Slider } from "../components/ui/slider";
import { Button } from "../components/ui/button";
import type { FormRendererProps, RenderableForm } from "../types";
import {
  DEFAULT_MARKETING_OPTIN_LABEL,
  getMarketingOptinContent,
  getPrivacyConsentContent,
  normalizeConsentPath,
  PRIVACY_POLICY_LINK_TEXT,
  PRIVACY_POLICY_TOKEN,
} from "../shared/consent";
import {
  getAddressFieldsForCountry,
  normalizeAddressCountry,
  type AddressCountry,
  type AddressFieldKey,
} from "../shared/address";
import {
  formatDateForDisplay,
  formatDateValue,
  parseDateValue,
} from "../shared/date";
import { getPhonePlaceholder, isPhoneField } from "../shared/phone";

type RenderableField = NonNullable<RenderableForm["fields"]>[number] & {
  type?: string | null;
  name?: string | null;
  minDate?: string | null;
  maxDate?: string | null;
};

type SubmissionStatus =
  | { kind: "idle" }
  | { kind: "submitting" }
  | { kind: "success" }
  | { kind: "error"; message: string };

type AddressRenderableMeta = {
  _addressKey?: string;
  _addressCountry?: AddressCountry;
  _addressFieldKey?: AddressFieldKey;
  _addressShowLabel?: boolean;
};

function isNameSecondaryField(field: {
  _paired?: "first" | "second";
  _addressKey?: string;
}) {
  return field._paired === "second" && !field._addressKey;
}

function isAddressTrio(
  first: {
    _addressKey?: string;
    _addressCountry?: AddressCountry;
    _addressFieldKey?: AddressFieldKey;
  },
  second?: {
    _addressKey?: string;
    _addressCountry?: AddressCountry;
    _addressFieldKey?: AddressFieldKey;
  },
  third?: {
    _addressKey?: string;
    _addressCountry?: AddressCountry;
    _addressFieldKey?: AddressFieldKey;
  },
) {
  if (!first._addressKey || !second || !third) return false;
  if (
    first._addressKey !== second._addressKey ||
    first._addressKey !== third._addressKey ||
    first._addressCountry !== second._addressCountry ||
    first._addressCountry !== third._addressCountry
  ) {
    return false;
  }

  if (first._addressCountry === "uk") {
    return (
      first._addressFieldKey === "town_city" &&
      second._addressFieldKey === "county" &&
      third._addressFieldKey === "postcode"
    );
  }

  return (
    first._addressFieldKey === "city" &&
    second._addressFieldKey === "state" &&
    third._addressFieldKey === "zip_code"
  );
}

// Renders a field label with the `{privacyPolicy}` token swapped for a link
// to the privacy policy page (set in Forms → Settings). Falls back to plain
// text "Privacy Policy" when no privacy policy is configured. Returns the
// raw string when the token isn't present, so the common case is zero-cost.
function renderFieldLabel(
  label: string | null | undefined,
  privacyPolicyPath: string | null | undefined,
): ReactNode {
  if (!label) return null;
  const index = label.indexOf(PRIVACY_POLICY_TOKEN);
  if (index === -1) return label;

  const before = label.slice(0, index);
  const after = label.slice(index + PRIVACY_POLICY_TOKEN.length);

  if (!privacyPolicyPath) {
    return `${before}${PRIVACY_POLICY_LINK_TEXT}${after}`;
  }

  // Wrapping in a span makes the label a single inline container so that
  // whitespace on either side of the {privacyPolicy} token is preserved —
  // flex layout on FieldLabel would otherwise strip the trailing space
  // between surrounding text and the anchor.
  return (
    <span>
      {before}
      <a
        href={privacyPolicyPath}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(event) => event.stopPropagation()}
      >
        {PRIVACY_POLICY_LINK_TEXT}
      </a>
      {after}
    </span>
  );
}

function renderLabelWithRequiredMarker(
  label: ReactNode,
  showMarker: boolean,
): ReactNode {
  return (
    <span>
      {label}
      {showMarker && <span aria-hidden="true">*</span>}
    </span>
  );
}

function getFieldPlaceholder(field: {
  name?: string | null;
  label?: string | null;
  placeholder?: string | null;
  phoneFormat?: string | null;
  type?: string | null;
}) {
  if (isPhoneField(field)) {
    return getPhonePlaceholder(field.phoneFormat);
  }
  return field.placeholder ?? undefined;
}

type RenderableAddressField = {
  _key: string;
  label?: string | null;
  required?: boolean;
  helpText?: string | null;
  customValidationMessage?: string | null;
  defaultCountry?: string | null;
};

type RenderableDateField = {
  _renderKey: string;
  minDate?: string | null;
  maxDate?: string | null;
};

type DateFieldInputProps = {
  field: RenderableDateField;
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  invalid: boolean;
  disabled: boolean;
};

function DateFieldInput({
  field,
  value,
  onChange,
  onBlur,
  invalid,
  disabled,
}: DateFieldInputProps) {
  const [open, setOpen] = useState(false);
  const [timeZone, setTimeZone] = useState<string>();

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
    });

    return () => window.cancelAnimationFrame(frame);
  }, []);

  const selectedDate = parseDateValue(value);
  const minDate = parseDateValue(field.minDate);
  const maxDate = parseDateValue(field.maxDate);
  const disabledDates: Matcher[] = [];

  if (minDate) disabledDates.push({ before: minDate });
  if (maxDate) disabledDates.push({ after: maxDate });

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger>
        <InputGroup>
          <InputGroupAddon>
            <CalendarIcon className="size-4" />
          </InputGroupAddon>
          <InputGroupInput
            id={field._renderKey}
            readOnly
            value={selectedDate ? formatDateForDisplay(value) : ""}
            placeholder="Date not selected"
            aria-invalid={invalid || undefined}
            disabled={disabled}
            onBlur={onBlur}
            onClick={() => {
              if (!disabled) {
                setOpen(true);
              }
            }}
            className="cursor-pointer"
          />
        </InputGroup>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0">
        <Calendar
          mode="single"
          selected={selectedDate}
          onSelect={(next) => {
            onChange(next ? formatDateValue(next) : "");
            onBlur();
            setOpen(false);
          }}
          captionLayout="dropdown"
          startMonth={minDate}
          endMonth={maxDate}
          disabled={disabledDates}
          timeZone={timeZone}
          className="rounded-lg border"
        />
      </PopoverContent>
    </Popover>
  );
}

const defaultPortableTextComponents: PortableTextComponents = {};

export function FormRenderer({
  form,
  portableTextComponents = defaultPortableTextComponents,
}: FormRendererProps) {
  const privacyPolicyPath = normalizeConsentPath(form.privacyPolicyPath);
  const privacyConsent = getPrivacyConsentContent(form.consent);
  const marketingOptin = getMarketingOptinContent(form.consent);

  // Build a zod schema from the form field definitions. Memoised on
  // `form.fields` so it only rebuilds when the form itself changes.
  // Each field is enriched with `_renderKey` so that email-type fields
  // are always keyed as "email" regardless of what's stored in `name`.
  const { formSchema, defaultValues, fields } = useMemo(() => {
    const formFields = (form.fields ?? []) as RenderableField[];
    const shape: Record<string, z.ZodTypeAny> = {};
    const defaults: Record<string, string | boolean | number> = {};

    // Expand composite field types (e.g. "name" → first_name + last_name)
    // into their underlying text fields before zod and render-time logic
    // run. Each sub-field is tagged with `_paired` so the row-grouping
    // pass knows to render the two halves of a name field side-by-side.
    type ExpandableField = RenderableField &
      AddressRenderableMeta & {
        _paired?: "first" | "second";
      };
    const expandedFields: ExpandableField[] = formFields.flatMap(
      (field): ExpandableField[] => {
        if (field.type === "name") {
          return [
            {
              ...field,
              _key: `${field._key}_first`,
              type: "text",
              label: "Name",
              name: "first_name",
              placeholder: "First",
              _paired: "first",
            },
            {
              ...field,
              _key: `${field._key}_last`,
              type: "text",
              label: "\u00A0",
              name: "last_name",
              placeholder: "Last",
              _paired: "second",
            },
          ];
        }
        if ((field as { type?: string }).type === "address") {
          const addressField = field as ExpandableField &
            RenderableAddressField;
          const defaultCountry = normalizeAddressCountry(
            addressField.defaultCountry,
          );
          const countryFields = getAddressFieldsForCountry(defaultCountry);

          const expanded: ExpandableField[] = [];

          for (const subfield of countryFields) {
            expanded.push({
              ...addressField,
              _key: `${addressField._key}_${subfield.key}`,
              type: "text",
              label: subfield.label,
              name: `${subfield.key}__${addressField._key}`,
              placeholder: subfield.placeholder,
              required: addressField.required ? subfield.required : false,
              _addressKey: addressField._key,
              _addressCountry: defaultCountry,
              _addressFieldKey: subfield.key,
              _addressShowLabel: true,
            });
          }

          return expanded;
        }
        return [field];
      },
    );

    const enriched = expandedFields.map((field) => {
      const renderKey: string =
        field.type === "email" ? "email" : (field.name ?? field._key);

      const requiredMessage =
        field._paired || field._addressKey
          ? "Required"
          : field.customValidationMessage?.trim() || "Required";

      let schema: z.ZodTypeAny;
      let defaultValue: string | boolean | number = "";

      if (field.type === "email") {
        if (field.required) {
          schema = z
            .string()
            .min(1, requiredMessage)
            .email(`${field.label} must be a valid email`);
        } else {
          schema = z.union([
            z.literal(""),
            z.string().email(`${field.label} must be a valid email`),
          ]);
        }
        defaultValue = field.defaultValue ?? "";
      } else if (field.type === "date") {
        schema = z.string().superRefine((value, context) => {
          const trimmed = value.trim();

          if (!trimmed) {
            if (field.required) {
              context.addIssue({
                code: z.ZodIssueCode.custom,
                message: requiredMessage,
              });
            }
            return;
          }

          if (!parseDateValue(trimmed)) {
            context.addIssue({
              code: z.ZodIssueCode.custom,
              message: `${field.label} must be a valid date`,
            });
            return;
          }

          if (field.minDate && trimmed < field.minDate) {
            context.addIssue({
              code: z.ZodIssueCode.custom,
              message: `${field.label} must be on or after ${formatDateForDisplay(field.minDate)}`,
            });
          }

          if (field.maxDate && trimmed > field.maxDate) {
            context.addIssue({
              code: z.ZodIssueCode.custom,
              message: `${field.label} must be on or before ${formatDateForDisplay(field.maxDate)}`,
            });
          }
        });
        defaultValue = "";
      } else if (field.type === "select" || field.type === "radio") {
        const allowedValues = (field.choices ?? [])
          .map((choice) => choice.value)
          .filter((value): value is string => typeof value === "string");
        const invalidMessage = `${field.label} has an invalid selection`;
        if (field.required) {
          schema = z
            .string()
            .min(1, requiredMessage)
            .refine((value) => allowedValues.includes(value), invalidMessage);
        } else {
          schema = z.union([
            z.literal(""),
            z
              .string()
              .refine((value) => allowedValues.includes(value), invalidMessage),
          ]);
        }
        defaultValue = field.defaultValue ?? "";
      } else if (field.type === "checkbox" || field.type === "switch") {
        if (field.required) {
          schema = z
            .boolean()
            .refine((value) => value === true, requiredMessage);
        } else {
          schema = z.boolean();
        }
        defaultValue = field.defaultChecked ?? false;
      } else if (field.type === "slider") {
        const min = field.sliderMin ?? 0;
        const max = field.sliderMax ?? 100;
        schema = z
          .number()
          .min(min, `${field.label} must be at least ${min}`)
          .max(max, `${field.label} must be at most ${max}`);
        defaultValue = field.sliderDefault ?? min;
      } else {
        // text, textarea
        schema = z.string();
        if (field.required) {
          schema = (schema as z.ZodString).min(1, requiredMessage);
        } else {
          schema = schema.optional();
        }
        defaultValue = field.defaultValue ?? "";
      }

      shape[renderKey] = schema;
      defaults[renderKey] = defaultValue;

      return { ...field, _renderKey: renderKey };
    });

    shape.privacyConsent = z
      .boolean()
      .refine((value) => value === true, "Required");
    defaults.privacyConsent = false;

    shape.marketingOptIn = z.boolean();
    defaults.marketingOptIn = false;

    return {
      formSchema: z.object(shape),
      defaultValues: defaults,
      fields: enriched,
    };
  }, [form.fields]);

  // Group name-expansion sub-fields into paired rows so the renderer can
  // wrap each pair in a two-column grid. Only composite-type expansions
  // produce `_paired` markers, so regular fields always render on their
  // own row.
  const renderGroups = useMemo(() => {
    type Field = (typeof fields)[number];
    type Group =
      | { kind: "single"; field: Field }
      | { kind: "trio"; first: Field; second: Field; third: Field }
      | { kind: "pair"; left: Field; right: Field };

    const groups: Group[] = [];
    let i = 0;
    while (i < fields.length) {
      const current = fields[i];
      const next = fields[i + 1];
      const third = fields[i + 2];
      if (isAddressTrio(current, next, third)) {
        groups.push({ kind: "trio", first: current, second: next, third });
        i += 3;
      } else if (current._paired === "first" && next?._paired === "second") {
        groups.push({ kind: "pair", left: current, right: next });
        i += 2;
      } else {
        groups.push({ kind: "single", field: current });
        i += 1;
      }
    }
    return groups;
  }, [fields]);

  const rhf = useForm({
    resolver: zodResolver(formSchema),
    defaultValues,
  });

  const [status, setStatus] = useState<SubmissionStatus>({ kind: "idle" });

  // Bot trap: honeypot controlled input. Humans never see the hidden field;
  // bots fill every input and push a non-empty value into state, which the
  // server rejects as spam.
  const [honeyValue, setHoneyValue] = useState("");

  async function onSubmit(values: Record<string, unknown>) {
    setStatus({ kind: "submitting" });

    // Bot trap: timestamp. `performance.timeOrigin` is the moment the current
    // browsing context started loading — paired with a server-side minimum
    // fill duration, this rejects submissions that arrive implausibly fast
    // (naive bots POSTing immediately after scraping).
    const loadedAt =
      typeof window !== "undefined" && window.performance
        ? window.performance.timeOrigin
        : null;

    try {
      const res = await fetch("/api/forms/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          formId: form._id,
          data: values,
          _hp_website: honeyValue,
          _loadedAt: loadedAt,
        }),
      });

      const body = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!res.ok) {
        setStatus({
          kind: "error",
          message: body?.error ?? "Something went wrong. Please try again.",
        });
        return;
      }

      // Success — either redirect or show the confirmation message.
      if (
        form.confirmation?.type === "redirect" &&
        form.confirmation.redirectUrl
      ) {
        window.location.assign(form.confirmation.redirectUrl);
        return;
      }

      setStatus({ kind: "success" });
    } catch {
      setStatus({
        kind: "error",
        message: "Network error. Please try again.",
      });
    }
  }

  // Show the confirmation message in place of the form after a successful
  // non-redirect submission.
  if (status.kind === "success" && form.confirmation?.type === "message") {
    return (
      <div role="status">
        {form.confirmation.message ? (
          <PortableText
            value={form.confirmation.message as TypedObject[]}
            components={portableTextComponents}
          />
        ) : (
          <p>Thanks — we&apos;ll be in touch shortly.</p>
        )}
      </div>
    );
  }

  const isSubmitting = status.kind === "submitting";

  const renderFormField = (field: (typeof fields)[number]) => (
    <Controller
      key={field._key}
      name={field._renderKey}
      control={rhf.control}
      render={({ field: controllerField, fieldState }) => {
        const rawValue = controllerField.value;
        const textValue = typeof rawValue === "string" ? rawValue : "";
        const boolValue = typeof rawValue === "boolean" ? rawValue : false;
        const numValue =
          typeof rawValue === "number" ? rawValue : (field.sliderMin ?? 0);
        const isHorizontal =
          field.type === "checkbox" || field.type === "switch";

        return (
          <Field
            data-invalid={fieldState.invalid || undefined}
            orientation={isHorizontal ? "horizontal" : undefined}
          >
            {!isHorizontal && field._addressShowLabel !== false && (
              <FieldLabel
                htmlFor={field._renderKey}
                style={isNameSecondaryField(field) ? { opacity: 0 } : undefined}
              >
                {renderLabelWithRequiredMarker(
                  renderFieldLabel(field.label, privacyPolicyPath),
                  Boolean(field.required && !isNameSecondaryField(field)),
                )}
              </FieldLabel>
            )}

            {field.type === "textarea" && (
              <Textarea
                name={controllerField.name}
                ref={controllerField.ref}
                onBlur={controllerField.onBlur}
                onChange={controllerField.onChange}
                value={textValue}
                id={field._renderKey}
                placeholder={getFieldPlaceholder(field)}
                aria-invalid={fieldState.invalid || undefined}
                disabled={isSubmitting}
              />
            )}

            {field.type === "date" && (
              <DateFieldInput
                field={field}
                value={textValue}
                onChange={controllerField.onChange}
                onBlur={controllerField.onBlur}
                invalid={fieldState.invalid}
                disabled={isSubmitting}
              />
            )}

            {(field.type === "text" || field.type === "email") && (
              <Input
                name={controllerField.name}
                ref={controllerField.ref}
                onBlur={controllerField.onBlur}
                onChange={controllerField.onChange}
                value={textValue}
                id={field._renderKey}
                type={field.type === "email" ? "email" : "text"}
                placeholder={getFieldPlaceholder(field)}
                aria-invalid={fieldState.invalid || undefined}
                disabled={isSubmitting}
              />
            )}

            {field.type === "select" && (
              <Select
                value={textValue}
                onValueChange={controllerField.onChange}
                disabled={isSubmitting}
              >
                <SelectTrigger
                  id={field._renderKey}
                  aria-invalid={fieldState.invalid || undefined}
                  onBlur={controllerField.onBlur}
                >
                  <SelectValue
                    placeholder={field.placeholder ?? "Select an option"}
                  />
                </SelectTrigger>
                <SelectContent>
                  {(field.choices ?? []).map((choice) => (
                    <SelectItem key={choice._key} value={choice.value ?? ""}>
                      {choice.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            {field.type === "radio" && (
              <RadioGroup
                value={textValue}
                onValueChange={controllerField.onChange}
                disabled={isSubmitting}
              >
                {(field.choices ?? []).map((choice) => {
                  const choiceId = `${field._renderKey}-${choice._key}`;
                  return (
                    <Field key={choice._key} orientation="horizontal">
                      <RadioGroupItem
                        value={choice.value ?? ""}
                        id={choiceId}
                      />
                      <FieldLabel htmlFor={choiceId}>{choice.label}</FieldLabel>
                    </Field>
                  );
                })}
              </RadioGroup>
            )}

            {field.type === "checkbox" && (
              <Checkbox
                id={field._renderKey}
                checked={boolValue}
                onCheckedChange={controllerField.onChange}
                disabled={isSubmitting}
                aria-invalid={fieldState.invalid || undefined}
              />
            )}

            {field.type === "switch" && (
              <Switch
                id={field._renderKey}
                checked={boolValue}
                onCheckedChange={controllerField.onChange}
                disabled={isSubmitting}
                aria-invalid={fieldState.invalid || undefined}
              />
            )}

            {field.type === "slider" && (
              <Slider
                value={numValue}
                onValueChange={(next) => controllerField.onChange(next)}
                min={field.sliderMin ?? 0}
                max={field.sliderMax ?? 100}
                step={field.sliderStep ?? 1}
                disabled={isSubmitting}
                aria-label={field.label ?? undefined}
              />
            )}

            {isHorizontal && field._addressShowLabel !== false && (
              <FieldLabel htmlFor={field._renderKey}>
                {renderLabelWithRequiredMarker(
                  renderFieldLabel(field.label, privacyPolicyPath),
                  Boolean(field.required && !isNameSecondaryField(field)),
                )}
              </FieldLabel>
            )}

            {field.type === "slider" && (
              <FieldDescription>Value: {numValue}</FieldDescription>
            )}

            {field.helpText && (
              <FieldDescription>{field.helpText}</FieldDescription>
            )}
            {fieldState.error?.message && (
              <FieldError>{fieldState.error.message}</FieldError>
            )}
          </Field>
        );
      }}
    />
  );

  return (
    <form onSubmit={rhf.handleSubmit(onSubmit)} noValidate>
      {/*
        Honeypot: invisible to humans, filled in by naive form-scraping bots.
        Positioned offscreen rather than `display: none` so that bots parsing
        computed styles still see it in the DOM. aria-hidden + tabIndex={-1}
        + autoComplete="off" keep it out of the real user flow.
      */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          left: "-9999px",
          width: "1px",
          height: "1px",
          overflow: "hidden",
        }}
      >
        <label htmlFor="_hp_website">
          Leave this field empty
          <input
            id="_hp_website"
            name="_hp_website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeyValue}
            onChange={(event) => setHoneyValue(event.target.value)}
          />
        </label>
      </div>

      {status.kind === "error" && (
        <div role="alert">
          <p>{status.message}</p>
        </div>
      )}

      <FieldGroup>
        {renderGroups.map((group) =>
          group.kind === "trio" ? (
            <div key={`row-${group.first._key}`} className="@container">
              <div className="grid gap-4 @[28rem]:grid-cols-8">
                <div className="@[28rem]:col-span-3">
                  {renderFormField(group.first)}
                </div>
                <div className="@[28rem]:col-span-3">
                  {renderFormField(group.second)}
                </div>
                <div className="@[28rem]:col-span-2">
                  {renderFormField(group.third)}
                </div>
              </div>
            </div>
          ) : group.kind === "pair" ? (
            <div
              key={`row-${group.left._key}`}
              className="grid grid-cols-2 gap-4"
            >
              {renderFormField(group.left)}
              {renderFormField(group.right)}
            </div>
          ) : (
            renderFormField(group.field)
          ),
        )}

        <Controller
          name="privacyConsent"
          control={rhf.control}
          render={({ field, fieldState }) => {
            const checked =
              typeof field.value === "boolean" ? field.value : false;
            return (
              <Field
                data-invalid={fieldState.invalid || undefined}
                orientation="horizontal"
                className="items-start"
              >
                <Checkbox
                  id="privacyConsent"
                  checked={checked}
                  onCheckedChange={field.onChange}
                  disabled={isSubmitting}
                  aria-invalid={fieldState.invalid || undefined}
                />
                <div className="space-y-1">
                  <FieldLabel
                    htmlFor="privacyConsent"
                    className="text-xs font-normal"
                  >
                    {renderLabelWithRequiredMarker(
                      renderFieldLabel(privacyConsent.label, privacyPolicyPath),
                      true,
                    )}
                  </FieldLabel>
                  {privacyConsent.helpText && (
                    <FieldDescription className="text-xs font-normal">
                      {privacyConsent.helpText}
                    </FieldDescription>
                  )}
                  {fieldState.error?.message && (
                    <FieldError>{fieldState.error.message}</FieldError>
                  )}
                </div>
              </Field>
            );
          }}
        />

        <Controller
          name="marketingOptIn"
          control={rhf.control}
          render={({ field, fieldState }) => {
            const checked =
              typeof field.value === "boolean" ? field.value : false;
            return (
              <Field
                data-invalid={fieldState.invalid || undefined}
                orientation="horizontal"
                className="items-start"
              >
                <Checkbox
                  id="marketingOptIn"
                  checked={checked}
                  onCheckedChange={field.onChange}
                  disabled={isSubmitting}
                  aria-invalid={fieldState.invalid || undefined}
                />
                <div className="space-y-1">
                  <FieldLabel
                    htmlFor="marketingOptIn"
                    className="text-xs font-normal"
                  >
                    {marketingOptin.label || DEFAULT_MARKETING_OPTIN_LABEL}
                  </FieldLabel>
                  {marketingOptin.helpText && (
                    <FieldDescription className="text-xs font-normal">
                      {marketingOptin.helpText}
                    </FieldDescription>
                  )}
                  {fieldState.error?.message && (
                    <FieldError>{fieldState.error.message}</FieldError>
                  )}
                </div>
              </Field>
            );
          }}
        />

        <div className="mt-4 flex justify-start">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Submitting…" : (form.submitButtonText ?? "Submit")}
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}
