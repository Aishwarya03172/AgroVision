/** Strip control characters and trim; collapse internal whitespace for short fields. */
export function sanitizeString(input: string, opts?: { max?: number; collapse?: boolean }) {
  let value = input.replace(/[\u0000-\u001F\u007F]/g, "").trim();
  if (opts?.collapse) {
    value = value.replace(/\s+/g, " ");
  }
  if (opts?.max != null) {
    value = value.slice(0, opts.max);
  }
  return value;
}

export function sanitizeOptionalString(
  input: string | undefined | null,
  opts?: { max?: number; collapse?: boolean }
) {
  if (input == null) return input;
  return sanitizeString(input, opts);
}
