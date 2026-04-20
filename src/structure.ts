import type React from "react";
import type { StructureBuilder } from "sanity/structure";
import {
  CogIcon,
  ComposeIcon,
  DownloadIcon,
  EnvelopeIcon,
  FilterIcon,
} from "@sanity/icons";

import { SubmissionsExport } from "./client/submissions-export";

export type FormBuilderStructureOptions = {
  title?: string;
  icon?: React.ComponentType;
};

/**
 * Returns a list item that can be dropped into your Studio's structure.
 *
 * ```ts
 * import { formBuilderStructure } from "@forge/sanity-forms-plugin";
 *
 * export const structure: StructureResolver = (S) =>
 *   S.list().title("Content").items([
 *     // ...other items
 *     formBuilderStructure(S),
 *   ]);
 * ```
 */
export function formBuilderStructure(
  S: StructureBuilder,
  options: FormBuilderStructureOptions = {},
) {
  const title = options.title ?? "Forms";
  const icon = options.icon ?? ComposeIcon;

  return S.listItem()
    .title(title)
    .icon(icon)
    .child(
      S.list()
        .title(title)
        .items([
          S.listItem()
            .title("Forms")
            .icon(ComposeIcon)
            .schemaType("form")
            .child(S.documentTypeList("form").title("Forms")),
          S.listItem()
            .title("Submissions")
            .icon(EnvelopeIcon)
            .child(
              S.list()
                .title("Submissions")
                .items([
                  S.listItem()
                    .title("All submissions")
                    .icon(EnvelopeIcon)
                    .schemaType("formSubmission")
                    .child(
                      S.documentTypeList("formSubmission")
                        .title("All submissions")
                        .initialValueTemplates([])
                        .defaultOrdering([
                          { field: "submittedAt", direction: "desc" },
                        ]),
                    ),
                  S.listItem()
                    .title("By form")
                    .icon(FilterIcon)
                    .child(
                      S.documentTypeList("form")
                        .title("By form")
                        .child((formId) =>
                          S.documentList()
                            .title("Submissions")
                            .schemaType("formSubmission")
                            .filter(
                              '_type == "formSubmission" && form._ref == $formId',
                            )
                            .params({ formId })
                            .initialValueTemplates([])
                            .defaultOrdering([
                              { field: "submittedAt", direction: "desc" },
                            ]),
                        ),
                    ),
                  S.divider(),
                  S.listItem()
                    .title("Export as CSV")
                    .icon(DownloadIcon)
                    .child(
                      S.component(SubmissionsExport)
                        .title("Export as CSV")
                        .id("forms-submissions-export"),
                    ),
                ]),
            ),
          S.listItem()
            .title("Settings")
            .icon(CogIcon)
            .id("forms-settings")
            .child(
              S.document()
                .title("Forms settings")
                .schemaType("formsSettings")
                .documentId("formsSettings"),
            ),
        ]),
    );
}
