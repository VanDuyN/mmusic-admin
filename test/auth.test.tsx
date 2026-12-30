import { screen } from "@testing-library/react";
import { http } from "msw";
import { describe, expect, it } from "vitest";
import { useSession } from "@/api/session";
import { makeToken, openPage } from "./render";
import { API, ok, refuse, server } from "./server";

async function signIn(user: ReturnType<typeof openPage>["user"]) {
  await user.type(await screen.findByLabelText("Email"), "lan@example.com");
  await user.type(screen.getByLabelText("Password"), "a long password");
  await user.click(screen.getByRole("button", { name: "Sign in" }));
}

describe("signing in", () => {
  it("asks who is not signed in, and goes back to the page they wanted", async () => {
    const token = makeToken();
    let sent: unknown;
    server.use(
      http.post(`${API}/login`, async ({ request }) => {
        sent = await request.json();
        return ok({ token });
      }),
    );
    const { user, address } = openPage("/songs?q=one", { signedIn: false });
    await signIn(user);
    expect(await screen.findByRole("heading", { name: "Songs" })).toBeVisible();
    expect(address()).toBe("/songs?q=one");
    expect(sent).toEqual({ email: "lan@example.com", password: "a long password" });
    expect(useSession.getState().token).toBe(token);
  });

  it("checks the form before anything is sent", async () => {
    const { user } = openPage("/login", { signedIn: false });
    await user.type(await screen.findByLabelText("Email"), "lan");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByText("This is not an email address.")).toBeVisible();
    expect(screen.getByLabelText("Password")).toHaveAccessibleDescription("Fill this in.");
  });

  it.each([
    [401, "The email or the password is wrong."],
    [403, "This account is locked."],
    [429, "Too many attempts. Wait a little and try again."],
  ])("says why, after %i", async (status, text) => {
    server.use(http.post(`${API}/login`, () => refuse(status)));
    const { user } = openPage("/login", { signedIn: false });
    await signIn(user);
    expect(await screen.findByRole("alert")).toHaveTextContent(text);
  });

  it("lets nobody in who is not an administrator, and ends their session", async () => {
    let loggedOut: string | null = null;
    const token = makeToken();
    server.use(
      http.post(`${API}/login`, () => ok({ token })),
      http.get(`${API}/admin/me`, () => refuse(403)),
      http.post(`${API}/logout`, ({ request }) => {
        loggedOut = request.headers.get("authorization");
        return ok();
      }),
    );
    const { user } = openPage("/login", { signedIn: false });
    await signIn(user);
    expect(await screen.findByText("This account is not an administrator.")).toBeVisible();
    expect(useSession.getState().token).toBeNull();
    expect(loggedOut).toBe(`Bearer ${token}`);
  });
});

describe("a session", () => {
  it("ends on the sign-in page when the server refuses it", async () => {
    server.use(http.get(`${API}/admin/songs`, () => refuse(401)));
    const { address } = openPage("/songs");
    expect(await screen.findByText("Your session has ended. Sign in again.")).toBeVisible();
    expect(address()).toBe("/login");
  });

  it("ends when the role was taken back", async () => {
    server.use(http.get(`${API}/admin/me`, () => refuse(403)));
    openPage("/songs");
    expect(await screen.findByRole("button", { name: "Sign in" })).toBeVisible();
    expect(useSession.getState().token).toBeNull();
  });

  it("offers another try when the server cannot be reached", async () => {
    server.use(http.get(`${API}/admin/me`, () => refuse(404), { once: true }));
    const { user } = openPage("/songs");
    await user.click(await screen.findByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { name: "Songs" })).toBeVisible();
  });

  it("ends with the button, here and on the server", async () => {
    let calls = 0;
    server.use(
      http.post(`${API}/logout`, () => {
        calls += 1;
        return ok();
      }),
    );
    const { user } = openPage("/songs");
    await user.click(await screen.findByRole("button", { name: "Sign out" }));
    expect(await screen.findByLabelText("Password")).toBeVisible();
    await expect.poll(() => calls).toBe(1);
  });
});

it("changes the language of the page", async () => {
  const { user } = openPage("/login", { signedIn: false });
  await user.selectOptions(await screen.findByLabelText("Language"), "vi");
  expect(await screen.findByRole("heading", { name: "Đăng nhập" })).toBeVisible();
});

it("says that a page does not exist", async () => {
  openPage("/nowhere");
  expect(await screen.findByRole("heading", { name: "This page does not exist" })).toBeVisible();
});
