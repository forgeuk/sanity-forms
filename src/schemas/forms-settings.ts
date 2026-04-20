import { CogIcon } from "@sanity/icons";
import { defineType, defineField } from "sanity";

export type FormsSettingsTypeOptions = {
  privacyPolicyRefTypes?: string[];
};

export function createFormsSettingsType(
  options: FormsSettingsTypeOptions = {},
) {
  const privacyPolicyRefTypes = options.privacyPolicyRefTypes ?? ["page"];

  return defineType({
    name: "formsSettings",
    title: "Forms settings",
    type: "document",
    icon: CogIcon,
    fields: [
      defineField({
        name: "privacyPolicy",
        title: "Privacy policy page",
        description:
          "Pick the page on your site that hosts your privacy policy. Used anywhere the forms plugin needs to link to it — preset consent checkboxes, legal copy, etc.",
        type: "reference",
        to: privacyPolicyRefTypes.map((type) => ({ type })),
      }),
    ],
    preview: {
      prepare: () => ({ title: "Forms settings" }),
    },
  });
}

export const formsSettingsType = createFormsSettingsType();
