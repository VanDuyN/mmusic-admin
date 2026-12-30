import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import { describe, expect, it } from "vitest";
import { openPage } from "./render";
import { API, artist, ok, refuse, server, song } from "./server";

/** Answers a list of songs and notes the query of every request. */
function listenToSongs(answer: () => { data: object[]; total: number }) {
  const seen: Record<string, string>[] = [];
  server.use(
    http.get(`${API}/admin/songs`, ({ request }) => {
      seen.push(Object.fromEntries(new URL(request.url).searchParams));
      return ok(answer());
    }),
  );
  return seen;
}
const many = (count: number) =>
  Array.from({ length: count }, (_, index) => song(`s${index}`, `Song ${index}`));

describe("the list of songs", () => {
  it("shows what the server has", async () => {
    openPage("/songs");
    const row = await screen.findByRole("row", { name: /One/ });
    expect(within(row).getByText("An")).toBeVisible();
    expect(within(row).getByText("12")).toBeVisible();
    expect(within(row).getByText("Visible")).toBeVisible();
    expect(screen.getByText("1–2 of 2")).toBeVisible();
  });

  it("searches when typing pauses, from the first page", async () => {
    const seen = listenToSongs(() => ({ data: many(20), total: 45 }));
    const { user, address } = openPage("/songs?page=2");
    await screen.findByText("21–40 of 45");
    await user.type(screen.getByRole("searchbox", { name: "Search" }), "one ");
    await waitFor(() => expect(address()).toBe("/songs?q=one"));
    await waitFor(() => expect(seen.at(-1)).toMatchObject({ q: "one", offset: "0" }));
    expect(seen).toHaveLength(2);
  });

  it("filters, sorts and turns pages in the address", async () => {
    const seen = listenToSongs(() => ({ data: many(20), total: 45 }));
    const { user, address } = openPage("/songs");
    await user.selectOptions(await screen.findByLabelText("Visibility"), "hidden");
    await user.selectOptions(screen.getByLabelText("Sort"), "plays");
    await user.click(await screen.findByRole("button", { name: "Next page" }));
    expect(address()).toBe("/songs?visibility=hidden&sort=plays&page=2");
    await waitFor(() =>
      expect(seen.at(-1)).toEqual({
        visibility: "hidden",
        sort: "plays",
        limit: "20",
        offset: "20",
      }),
    );
  });

  it("ignores values in the address that do not exist", async () => {
    const seen = listenToSongs(() => ({ data: many(1), total: 1 }));
    openPage("/songs?sort=evil&visibility=x&page=-4");
    await screen.findByText("Song 0");
    expect(seen[0]).toMatchObject({ sort: "newest", visibility: "all", offset: "0" });
  });

  it("goes to the last page when the one in the address is gone", async () => {
    listenToSongs(() => ({ data: many(5), total: 25 }));
    const { address } = openPage("/songs?page=9");
    await screen.findByText("21–25 of 25");
    expect(address()).toBe("/songs?page=2");
  });

  it("tells an empty list from a search without results", async () => {
    listenToSongs(() => ({ data: [], total: 0 }));
    const { user, address } = openPage("/songs?q=zzz&sort=name");
    await user.click(await screen.findByRole("button", { name: "Clear search and filters" }));
    expect(await screen.findByRole("heading", { name: "No songs yet" })).toBeVisible();
    expect(address()).toBe("/songs?sort=name");
    expect(screen.getByRole("searchbox")).toHaveValue("");
  });

  it("offers another try after an error", async () => {
    server.use(http.get(`${API}/admin/songs`, () => refuse(400), { once: true }));
    const { user } = openPage("/songs");
    await user.click(await screen.findByRole("button", { name: "Try again" }));
    expect(await screen.findByText("1–2 of 2")).toBeVisible();
  });

  it("names the artist it is filtered by, and lets go of the filter", async () => {
    server.use(http.get(`${API}/admin/artists/a1`, () => ok({ data: artist("a1", "An") })));
    const seen = listenToSongs(() => ({ data: many(1), total: 1 }));
    const { user, address } = openPage("/songs?artistId=a1");
    await user.click(await screen.findByRole("button", { name: "Remove filter: Artist: An" }));
    expect(seen[0]).toMatchObject({ artistId: "a1" });
    expect(address()).toBe("/songs");
  });

  it("hides a song", async () => {
    let hidden = false;
    listenToSongs(() => ({ data: [song("s1", "One", { hidden })], total: 1 }));
    server.use(
      http.patch(`${API}/admin/songs/s1`, async ({ request }) => {
        ({ hidden } = (await request.json()) as { hidden: boolean });
        return ok({ data: song("s1", "One", { hidden }) });
      }),
    );
    const { user } = openPage("/songs");
    await user.click(await screen.findByRole("button", { name: "Hide One" }));
    expect(await screen.findByRole("button", { name: "Show One" })).toBeVisible();
    expect(await screen.findByText("One is hidden from the app")).toBeVisible();
  });

  it("deletes a song only after asking", async () => {
    let songs = [song("s1", "One"), song("s2", "Two")];
    listenToSongs(() => ({ data: songs, total: songs.length }));
    server.use(
      http.delete(`${API}/admin/songs/s1`, () => {
        songs = songs.slice(1);
        return ok();
      }),
    );
    const { user } = openPage("/songs");
    await user.click(await screen.findByRole("button", { name: "Delete One" }));
    await user.click(await screen.findByRole("button", { name: "Cancel" }));
    expect(songs).toHaveLength(2);

    await user.click(screen.getByRole("button", { name: "Delete One" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Delete One?" });
    await user.click(within(dialog).getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(screen.queryByRole("row", { name: /One/ })).toBeNull());
    expect(screen.getByRole("row", { name: /Two/ })).toBeVisible();
  });
});

it("says why an artist cannot be deleted", async () => {
  server.use(http.delete(`${API}/admin/artists/a1`, () => refuse(409)));
  const { user } = openPage("/artists");
  await user.click(await screen.findByRole("button", { name: "Delete An" }));
  await user.click(await screen.findByRole("button", { name: "Delete" }));
  expect(await screen.findByText(/^This artist still has albums/)).toBeVisible();
});

it("leads from the count of an artist to their songs", async () => {
  openPage("/artists");
  const row = await screen.findByRole("row", { name: /An/ });
  expect(within(row).getByRole("link", { name: "2" })).toHaveAttribute(
    "href",
    "/songs?artistId=a1",
  );
});
