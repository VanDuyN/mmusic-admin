import { http } from "msw";
import { describe, expect, it } from "vitest";
import { client } from "@/api/client";
import { lifetimeOf, SESSION_KEY, followOtherTabs, useSession } from "@/api/session";
import { makeToken } from "./render";
import { API, ok, refuse, server } from "./server";

const token = () => useSession.getState().token;

/** Answers /admin/me and notes the tokens it was asked with. */
function listen() {
  const seen: (string | null)[] = [];
  server.use(
    http.get(`${API}/admin/me`, ({ request }) => {
      seen.push(request.headers.get("authorization"));
      return ok({ data: {} });
    }),
  );
  return seen;
}

describe("client", () => {
  it("sends a young token as it is", async () => {
    const seen = listen();
    const young = makeToken(60);
    useSession.getState().signIn(young);
    await client.get("/admin/me");
    expect(seen).toEqual([`Bearer ${young}`]);
  });

  it("renews a token past half of its life, once for all requests", async () => {
    const seen = listen();
    const fresh = makeToken(0, "fresh");
    let renewals = 0;
    server.use(
      http.post(`${API}/renewToken`, () => {
        renewals += 1;
        return ok({ token: fresh });
      }),
    );
    useSession.getState().signIn(makeToken(2_000));
    await Promise.all([client.get("/admin/me"), client.get("/admin/me")]);
    expect(renewals).toBe(1);
    expect(seen).toEqual([`Bearer ${fresh}`, `Bearer ${fresh}`]);
    expect(token()).toBe(fresh);
  });

  it("goes on with the old token when it cannot be renewed", async () => {
    const seen = listen();
    server.use(http.post(`${API}/renewToken`, () => refuse(500)));
    const old = makeToken(2_000);
    useSession.getState().signIn(old);
    await client.get("/admin/me");
    expect(seen).toEqual([`Bearer ${old}`]);
    expect(token()).toBe(old);
  });

  it("stays signed out when that happens during a renewal", async () => {
    listen();
    server.use(
      http.post(`${API}/renewToken`, () => {
        useSession.getState().signOut();
        return ok({ token: makeToken() });
      }),
    );
    useSession.getState().signIn(makeToken(2_000));
    await client.get("/admin/me");
    expect(token()).toBeNull();
  });

  it("ends the session when the token is refused", async () => {
    server.use(http.get(`${API}/admin/me`, () => refuse(401)));
    useSession.getState().signIn(makeToken());
    await expect(client.get("/admin/me")).rejects.toThrow();
    expect(useSession.getState()).toMatchObject({ token: null, expired: true });
  });

  it("keeps a new session when an answer to the old one is late", async () => {
    const next = makeToken(0, "next");
    server.use(
      http.get(`${API}/admin/me`, () => {
        useSession.getState().signIn(next);
        return refuse(401);
      }),
    );
    useSession.getState().signIn(makeToken());
    await expect(client.get("/admin/me")).rejects.toThrow();
    expect(token()).toBe(next);
  });
});

describe("session", () => {
  it("cannot read the lifetime of something that is not a token", () => {
    expect(lifetimeOf("nonsense")).toBeUndefined();
    expect(lifetimeOf(`h.${btoa("{}")}.s`)).toBeUndefined();
  });

  it("follows the other tabs", () => {
    const stop = followOtherTabs();
    useSession.getState().signIn("one");
    localStorage.setItem(SESSION_KEY, JSON.stringify({ state: { token: null }, version: 0 }));
    window.dispatchEvent(new StorageEvent("storage", { key: SESSION_KEY }));
    expect(token()).toBeNull();
    stop();
  });
});
