import { format, isValid, parse } from "date-fns";

export const DATE_VALUE_FORMAT = "yyyy-MM-dd";
export const DATE_DISPLAY_FORMAT = "PPP";
const DATE_VALUE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function parseDateValue(value?: string | null) {
  if (!value || !DATE_VALUE_PATTERN.test(value)) return undefined;

  const parsed = parse(value, DATE_VALUE_FORMAT, new Date());
  if (!isValid(parsed)) return undefined;
  if (format(parsed, DATE_VALUE_FORMAT) !== value) return undefined;

  return parsed;
}

export function formatDateValue(date: Date) {
  return format(date, DATE_VALUE_FORMAT);
}

export function formatDateForDisplay(value?: string | null) {
  const parsed = parseDateValue(value);
  return parsed ? format(parsed, DATE_DISPLAY_FORMAT) : "";
}

export function isDateValueInRange(
  value: string,
  minDate?: string | null,
  maxDate?: string | null,
) {
  if (minDate && value < minDate) return false;
  if (maxDate && value > maxDate) return false;
  return true;
}
