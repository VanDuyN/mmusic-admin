import axios, { type AxiosError } from "axios";
import { API_URL } from "@/lib/env";
import { lifetimeOf, useSession } from "./session";

/** Without a session: signing in, and renewing. */
export const publicClient = axios.create({ baseURL: API_URL, timeout: 20_000 });

/** Sends the token, renews it in time, and ends the session when it is refused. */
export const client = axios.create({ baseURL: API_URL, timeout: 20_000 });

client.interceptors.request.use(async (config) => {
  const token = await freshToken();
  if (token) config.headers.set("Authorization", `Bearer ${token}`);
  return config;
});

client.interceptors.response.use(undefined, (error: AxiosError) => {
  if (error.response?.status === 401) {
    // An answer to an old token says nothing about the one that replaced it.
    const sent = error.config?.headers.get("Authorization");
    const { token, signOut } = useSession.getState();
    if (token && sent === `Bearer ${token}`) signOut("expired");
  }
  return Promise.reject(error);
});

let renewing: Promise<string | null> | null = null;

/**
 * The API has no second token to renew with: only one that still works can be
 * exchanged. So it is renewed from the middle of its life on.
 */
async function freshToken(): Promise<string | null> {
  const { token } = useSession.getState();
  const lifetime = token ? lifetimeOf(token) : undefined;
  if (!token || !lifetime) return token;
  const now = Date.now();
  if (now >= lifetime.until || now < (lifetime.from + lifetime.until) / 2) return token;
  // Several requests at once share one renewal.
  renewing ??= renew(token).finally(() => {
    renewing = null;
  });
  return renewing;
}

async function renew(token: string): Promise<string | null> {
  try {
    const { data } = await publicClient.post<{ token: string }>(
      "/renewToken",
      {},
      { headers: { Authorization: `Bearer ${token}` } },
    );
    // Somebody may have signed out meanwhile.
    if (useSession.getState().token !== token) return useSession.getState().token;
    useSession.getState().signIn(data.token);
    return data.token;
  } catch {
    // The old one still works; the next request tries again.
    return token;
  }
}
