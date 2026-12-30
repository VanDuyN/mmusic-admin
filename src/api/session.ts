import { create } from "zustand";
import { persist } from "zustand/middleware";

interface SessionState {
  token: string | null;
  /** The last session was refused by the server, for the sign-in page to say. */
  expired: boolean;
  signIn: (token: string) => void;
  signOut: (reason?: "expired") => void;
}

export const SESSION_KEY = "mmusic-admin.session";

export const useSession = create<SessionState>()(
  persist(
    (set) => ({
      token: null,
      expired: false,
      signIn: (token) => set({ token, expired: false }),
      signOut: (reason) => set({ token: null, expired: reason === "expired" }),
    }),
    { name: SESSION_KEY, partialize: ({ token }) => ({ token }) },
  ),
);

/** Signing in or out in one tab counts in the others. */
export function followOtherTabs(): () => void {
  const follow = ({ key }: StorageEvent) => {
    if (key === SESSION_KEY) void useSession.persist.rehydrate();
    // Everything was cleared.
    if (key === null) useSession.getState().signOut();
  };
  window.addEventListener("storage", follow);
  return () => window.removeEventListener("storage", follow);
}

/** When the token was made and when it ends, in milliseconds; undefined if it cannot be read. */
export function lifetimeOf(token: string): { from: number; until: number } | undefined {
  try {
    const payload = token.split(".")[1] ?? "";
    const { iat, exp } = JSON.parse(atob(payload.replaceAll("-", "+").replaceAll("_", "/")));
    if (typeof iat !== "number" || typeof exp !== "number") return undefined;
    return { from: iat * 1000, until: exp * 1000 };
  } catch {
    return undefined;
  }
}
