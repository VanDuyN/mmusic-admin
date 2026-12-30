import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import { describe, expect, it } from "vitest";
import { openPage } from "./render";
import { API, ok, refuse, server, stats, user as account } from "./server";

describe("users", () => {
  it("filters the accounts", async () => {
    const seen: string[] = [];
    server.use(
      http.get(`${API}/admin/users`, ({ request }) => {
        seen.push(new URL(request.url).search);
        return ok({ data: [account], total: 1 });
      }),
    );
    const { user } = openPage("/users");
    await user.selectOptions(await screen.findByLabelText("Status"), "locked");
    await user.selectOptions(screen.getByLabelText("Role"), "user");
    await waitFor(() => expect(seen.at(-1)).toContain("status=locked&role=user"));
    expect(await screen.findByText("minh@example.com")).toBeVisible();
  });

  it("locks an account after asking, and unlocks it", async () => {
    let locked = false;
    const answer = () => ok({ data: { ...account, locked } });
    server.use(
      http.get(`${API}/admin/users/u2`, answer),
      http.post(`${API}/admin/users/u2/:action`, ({ params }) => {
        locked = params.action === "lock";
        return answer();
      }),
    );
    const { user } = openPage("/users/u2");
    await user.click(await screen.findByRole("button", { name: "Lock account" }));
    expect(locked).toBe(false);
    const dialog = await screen.findByRole("alertdialog", { name: "Lock the account of Minh?" });
    await user.click(within(dialog).getByRole("button", { name: "Lock account" }));
    await user.click(await screen.findByRole("button", { name: "Unlock account" }));
    expect(await screen.findByRole("button", { name: "Lock account" })).toBeVisible();
    expect(locked).toBe(false);
  });

  it("does not offer to lock an administrator", async () => {
    server.use(
      http.get(`${API}/admin/users/u2`, () => ok({ data: { ...account, role: "admin" } })),
    );
    openPage("/users/u2");
    expect(await screen.findByText(/^An administrator cannot be locked/)).toBeVisible();
    expect(screen.queryByRole("button", { name: "Lock account" })).toBeNull();
  });
});

describe("overview", () => {
  it("shows the figures", async () => {
    openPage("/");
    const songs = await screen.findByRole("row", { name: /^Songs/ });
    expect(within(songs).getByText("1,200")).toBeVisible();
    expect(within(songs).getByRole("link", { name: "2" })).toHaveAttribute(
      "href",
      "/songs?visibility=hidden",
    );
    expect(screen.getByText("3,456 plays, 1 favourite, 7 playlists")).toBeVisible();
    expect(screen.getByText("3 new accounts in 2 days")).toBeVisible();
    expect(screen.getByRole("link", { name: "One" })).toHaveAttribute("href", "/songs/s1");
    expect(screen.getByText("Nobody has liked a song yet.")).toBeVisible();
  });

  it("asks for another period, in the time zone of the browser", async () => {
    const seen: URLSearchParams[] = [];
    server.use(
      http.get(`${API}/admin/stats`, ({ request }) => {
        seen.push(new URL(request.url).searchParams);
        return ok({ data: stats });
      }),
    );
    const { user } = openPage("/");
    await user.selectOptions(await screen.findByLabelText("Period"), "7");
    await waitFor(() => expect(seen.map((params) => params.get("days"))).toEqual(["30", "7"]));
    expect(seen[0]?.get("utcOffset")).toBe(String(-new Date().getTimezoneOffset()));
  });

  it("says that the figures could not be loaded", async () => {
    server.use(http.get(`${API}/admin/stats`, () => refuse(400)));
    openPage("/");
    expect(await screen.findByRole("alert")).toHaveTextContent("This could not be loaded");
  });
});
