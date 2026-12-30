export const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:3000").replace(
  /\/+$/,
  "",
);

/** The address of a file whose path the API gave. */
export function mediaUrl(path: string): string {
  return `${API_URL}/${path.split("/").map(encodeURIComponent).join("/")}`;
}
