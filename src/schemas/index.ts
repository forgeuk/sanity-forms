import { createFormType, formType } from "./form";
import { formFieldType } from "./form-field";
import { formSubmissionType } from "./form-submission";
import {
  createFormsSettingsType,
  formsSettingsType,
  type FormsSettingsTypeOptions,
} from "./forms-settings";

export function createFormBuilderSchemas(
  options: FormsSettingsTypeOptions = {},
) {
  return [
    formFieldType,
    createFormType(),
    formSubmissionType,
    createFormsSettingsType(options),
  ];
}

export const formBuilderSchemas = createFormBuilderSchemas();

export {
  createFormsSettingsType,
  createFormType,
  formType,
  formFieldType,
  formSubmissionType,
  formsSettingsType,
};
export type { FormsSettingsTypeOptions };
