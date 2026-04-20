import type { PortableTextComponents } from "next-sanity";

export type FormChoice = {
  _key?: string | null;
  label?: string | null;
  value?: string | null;
};

export type FormField = {
  _key: string;
  type?: string | null;
  label?: string | null;
  name?: string | null;
  required?: boolean | null;
  helpText?: string | null;
  placeholder?: string | null;
  defaultCountry?: string | null;
  phoneFormat?: string | null;
  defaultValue?: string | null;
  defaultChecked?: boolean | null;
  customValidationMessage?: string | null;
  minDate?: string | null;
  maxDate?: string | null;
  choices?: FormChoice[] | null;
  sliderMin?: number | null;
  sliderMax?: number | null;
  sliderStep?: number | null;
  sliderDefault?: number | null;
};

export type FormConfirmation = {
  type?: "message" | "redirect" | null;
  message?: unknown[] | null;
  redirectUrl?: string | null;
};

export type RenderableForm = {
  _id: string;
  title?: string | null;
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
  fields?: FormField[] | null;
  submitButtonText?: string | null;
  confirmation?: FormConfirmation | null;
  emailToSubmitter?: {
    enabled?: boolean | null;
    subject?: string | null;
    body?: unknown[] | null;
  } | null;
  notifications?: {
    enabled?: boolean | null;
    recipients?: string[] | null;
    subject?: string | null;
  } | null;
  privacyPolicyPath?: string | null;
};

export type FormRendererProps = {
  form: RenderableForm;
  portableTextComponents?: PortableTextComponents;
};
