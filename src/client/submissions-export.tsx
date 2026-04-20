import { useCallback, useEffect, useState } from "react";
import {
  Button,
  Card,
  Flex,
  Heading,
  Select,
  Stack,
  Text,
} from "@sanity/ui";
import { DownloadIcon } from "@sanity/icons";
import { useClient } from "sanity";

type FormOption = { _id: string; title: string };

type SubmissionForExport = {
  _id: string;
  submittedAt: string | null;
  formTitle: string | null;
  privacyConsentAccepted?: boolean | null;
  marketingOptIn?: boolean | null;
  privacyPolicyPath?: string | null;
  data: Array<{ label?: string; name?: string; value?: string }> | null;
};

export function SubmissionsExport() {
  const client = useClient({ apiVersion: "2024-01-01" });
  const [forms, setForms] = useState<FormOption[]>([]);
  const [selectedFormId, setSelectedFormId] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [lastMessage, setLastMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    client
      .fetch<FormOption[]>(
        `*[_type == "form"] | order(title asc){_id, title}`,
      )
      .then((result) => {
        if (!cancelled) setForms(result);
      });
    return () => {
      cancelled = true;
    };
  }, [client]);

  const handleDownload = useCallback(async () => {
    setBusy(true);
    setLastMessage(null);
    try {
      const query = selectedFormId
        ? `*[_type == "formSubmission" && form._ref == $formId] | order(submittedAt desc){
             _id,
             submittedAt,
             "formTitle": form->title,
             privacyConsentAccepted,
             marketingOptIn,
             privacyPolicyPath,
             data
           }`
        : `*[_type == "formSubmission"] | order(submittedAt desc){
             _id,
             submittedAt,
             "formTitle": form->title,
             privacyConsentAccepted,
             marketingOptIn,
             privacyPolicyPath,
             data
           }`;

      const params = selectedFormId ? { formId: selectedFormId } : {};
      const submissions = await client.fetch<SubmissionForExport[]>(
        query,
        params,
      );

      if (submissions.length === 0) {
        setLastMessage("No submissions to export.");
        return;
      }

      const csv = buildCsv(submissions);
      const selectedForm = forms.find((f) => f._id === selectedFormId);
      const filename = selectedForm
        ? `submissions-${slugify(selectedForm.title)}.csv`
        : "submissions-all.csv";

      triggerDownload(csv, filename);
      setLastMessage(
        `Downloaded ${submissions.length} submission${
          submissions.length === 1 ? "" : "s"
        }.`,
      );
    } catch (error) {
      console.error("Failed to export submissions:", error);
      setLastMessage("Something went wrong while exporting. Check the console.");
    } finally {
      setBusy(false);
    }
  }, [client, selectedFormId, forms]);

  return (
    <Card padding={5}>
      <Stack space={5} style={{ maxWidth: 640 }}>
        <Stack space={3}>
          <Heading as="h2" size={2}>
            Export submissions
          </Heading>
          <Text muted>
            Download form submissions as a CSV. Choose a specific form or
            export every submission across all forms.
          </Text>
        </Stack>

        <Stack space={3}>
          <Text size={1} weight="medium">
            Form
          </Text>
          <Select
            value={selectedFormId}
            onChange={(event) =>
              setSelectedFormId(event.currentTarget.value)
            }
          >
            <option value="">All forms</option>
            {forms.map((form) => (
              <option key={form._id} value={form._id}>
                {form.title}
              </option>
            ))}
          </Select>
        </Stack>

        <Flex align="center" gap={3}>
          <Button
            icon={DownloadIcon}
            text={busy ? "Preparing…" : "Download CSV"}
            onClick={handleDownload}
            disabled={busy}
            tone="primary"
          />
          {lastMessage && (
            <Text size={1} muted>
              {lastMessage}
            </Text>
          )}
        </Flex>
      </Stack>
    </Card>
  );
}

function buildCsv(submissions: SubmissionForExport[]): string {
  // Collect the union of all field labels across every submission so that
  // mixed-form exports still produce a consistent grid.
  const fieldLabels: string[] = [];
  const seen = new Set<string>();
  for (const sub of submissions) {
    for (const entry of sub.data ?? []) {
      const label = entry.label ?? entry.name;
      if (label && !seen.has(label)) {
        seen.add(label);
        fieldLabels.push(label);
      }
    }
  }

  const headers = [
    "Submitted at",
    "Form",
    "Privacy consent accepted",
    "Marketing opt-in",
    "Privacy policy path",
    ...fieldLabels,
  ];

  const rows = submissions.map((sub) => {
    const row: Record<string, string> = {
      "Submitted at": sub.submittedAt ?? "",
      Form: sub.formTitle ?? "",
      "Privacy consent accepted":
        typeof sub.privacyConsentAccepted === "boolean"
          ? String(sub.privacyConsentAccepted)
          : "",
      "Marketing opt-in":
        typeof sub.marketingOptIn === "boolean"
          ? String(sub.marketingOptIn)
          : "",
      "Privacy policy path": sub.privacyPolicyPath ?? "",
    };
    for (const entry of sub.data ?? []) {
      const label = entry.label ?? entry.name;
      if (label) row[label] = entry.value ?? "";
    }
    return headers.map((header) => row[header] ?? "");
  });

  return [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(","))
    .join("\n");
}

function escapeCsvCell(value: string): string {
  if (value.includes('"') || value.includes(",") || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function triggerDownload(content: string, filename: string) {
  // Prepend a UTF-8 BOM so Excel correctly detects the encoding.
  const blob = new Blob(["\uFEFF", content], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "form";
}
