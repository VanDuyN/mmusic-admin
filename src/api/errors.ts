import { isAxiosError } from "axios";

/** Undefined when there was no answer at all. */
export function statusOf(error: unknown): number | undefined {
  return isAxiosError(error) ? error.response?.status : undefined;
}

/** The names of the fields the server refused. */
export function refusedFields(error: unknown): string[] {
  const errors: unknown = isAxiosError(error) ? error.response?.data?.errors : undefined;
  if (!Array.isArray(errors)) return [];
  return errors.flatMap((item) => (typeof item?.field === "string" ? [item.field] : []));
}

const known = [400, 401, 403, 404, 409, 413, 415, 429, 503] as const;

/** The key of a message that says what happened. The server's own text is English only. */
export function errorKey(error: unknown) {
  const status = statusOf(error);
  if (status === undefined) return "errors.network" as const;
  const found = known.find((code) => code === status);
  return found ? (`errors.${found}` as const) : ("errors.server" as const);
}
