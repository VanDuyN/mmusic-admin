import type { AxiosProgressEvent } from "axios";
import { client, publicClient } from "./client";
import type { Inputs, Items, Kind, Me, Page, Stats, User, UserDetail } from "./types";

export type Query = Record<string, string | number | undefined>;
interface Data<T> {
  data: T;
}

export async function login(email: string, password: string): Promise<string> {
  const { data } = await publicClient.post<{ token: string }>("/login", { email, password });
  return data.token;
}

/** Takes the token, so that somebody who may not enter is never signed in here. */
export async function checkAdmin(token: string): Promise<Me> {
  const headers = { Authorization: `Bearer ${token}` };
  const { data } = await publicClient.get<Data<Me>>("/admin/me", { headers });
  return data.data;
}

export async function getMe(): Promise<Me> {
  const { data } = await client.get<Data<Me>>("/admin/me");
  return data.data;
}

export async function logout(token: string): Promise<void> {
  await publicClient.post("/logout", {}, { headers: { Authorization: `Bearer ${token}` } });
}

export async function getStats(days: number): Promise<Stats> {
  const params = { days, utcOffset: -new Date().getTimezoneOffset() };
  const { data } = await client.get<Data<Stats>>("/admin/stats", { params });
  return data.data;
}

export async function listItems<K extends Kind>(
  kind: K,
  params: Query,
  signal?: AbortSignal,
): Promise<Page<Items[K]>> {
  const { data } = await client.get<Page<Items[K]>>(`/admin/${kind}`, { params, signal });
  return data;
}

export async function getItem<K extends Kind>(kind: K, id: string): Promise<Items[K]> {
  const { data } = await client.get<Data<Items[K]>>(urlOf(kind, id));
  return data.data;
}

export async function saveItem<K extends Kind>(
  kind: K,
  input: Inputs[K],
  id?: string,
): Promise<Items[K]> {
  const { data } = id
    ? await client.put<Data<Items[K]>>(urlOf(kind, id), input)
    : await client.post<Data<Items[K]>>(`/admin/${kind}`, input);
  return data.data;
}

export async function setHidden(kind: Kind, id: string, hidden: boolean): Promise<void> {
  await client.patch(urlOf(kind, id), { hidden });
}

export async function deleteItem(kind: Kind, id: string): Promise<void> {
  await client.delete(urlOf(kind, id));
}

export async function listUsers(params: Query, signal?: AbortSignal): Promise<Page<User>> {
  const { data } = await client.get<Page<User>>("/admin/users", { params, signal });
  return data;
}

export async function getUser(id: string): Promise<UserDetail> {
  const { data } = await client.get<Data<UserDetail>>(`/admin/users/${encodeURIComponent(id)}`);
  return data.data;
}

export async function setLocked(id: string, locked: boolean): Promise<UserDetail> {
  const action = locked ? "lock" : "unlock";
  const url = `/admin/users/${encodeURIComponent(id)}/${action}`;
  const { data } = await client.post<Data<UserDetail>>(url);
  return data.data;
}

const MB = 1024 * 1024;
/** The same limits as the server's, to say so before anything is sent. */
export const uploadLimits = {
  image: { megabytes: 5, maxBytes: 5 * MB, extensions: ["jpg", "jpeg", "png", "webp"] },
  audio: { megabytes: 50, maxBytes: 50 * MB, extensions: ["mp3", "m4a", "ogg", "flac", "wav"] },
};
export type UploadKind = keyof typeof uploadLimits;

export async function uploadFile(
  kind: UploadKind,
  file: File,
  onProgress: (percent: number) => void,
  signal: AbortSignal,
): Promise<string> {
  const { data } = await client.post<Data<{ path: string }>>(`/admin/uploads/${kind}`, file, {
    headers: { "Content-Type": file.type || "application/octet-stream" },
    // As long as it takes on a slow line.
    timeout: 0,
    signal,
    onUploadProgress: ({ loaded, total }: AxiosProgressEvent) => {
      if (total) onProgress(Math.round((loaded / total) * 100));
    },
  });
  return data.data.path;
}

const urlOf = (kind: Kind, id: string) => `/admin/${kind}/${encodeURIComponent(id)}`;
