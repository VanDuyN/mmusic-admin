import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import { describe, expect, it } from "vitest";
import { openPage } from "./render";
import { API, album, ok, refuse, server, song } from "./server";

/** Takes what a form sends. */
function receive(method: "post" | "put", path: string) {
  const bodies: unknown[] = [];
  server.use(
    http[method](`${API}/admin/${path}`, async ({ request }) => {
      bodies.push(await request.json());
      return ok({ data: song("s9", "Rain") }, method === "post" ? 201 : 200);
    }),
  );
  return bodies;
}
const save = () => screen.getByRole("button", { name: "Save" });

describe("the form of a song", () => {
  it("says what is missing and sends nothing", async () => {
    const bodies = receive("post", "songs");
    const { user } = openPage("/songs/new");
    await user.click(await screen.findByRole("button", { name: "Save" }));
    expect(await screen.findByText("Choose at least one.")).toBeVisible();
    expect(screen.getByLabelText("Name")).toBeInvalid();
    expect(screen.getByLabelText("Name")).toHaveFocus();
    expect(screen.getAllByText("Fill this in.")).toHaveLength(2);
    expect(bodies).toEqual([]);
  });

  it("adds a song with its file, artist and category", async () => {
    const bodies = receive("post", "songs");
    server.use(
      http.post(`${API}/admin/uploads/audio`, () =>
        ok({ data: { path: "audio/uploads/rain.mp3" } }, 201),
      ),
    );
    const { user, address } = openPage("/songs/new");
    await user.type(await screen.findByLabelText("Name"), " Rain ");
    await user.type(screen.getByRole("combobox", { name: "Artists" }), "b");
    await screen.findByRole("option", { name: "Bình" });
    await user.keyboard("{ArrowDown}{Enter}");
    await user.click(screen.getByRole("combobox", { name: /^Categories/ }));
    await user.click(await screen.findByRole("option", { name: "Calm" }));
    await user.upload(
      screen.getByTestId("file-audio"),
      new File(["ID3"], "rain.mp3", { type: "audio/mpeg" }),
    );
    expect(await screen.findByDisplayValue("audio/uploads/rain.mp3")).toBeVisible();
    await user.click(save());

    expect(await screen.findByText("Rain was added")).toBeVisible();
    expect(address()).toBe("/songs");
    expect(bodies).toEqual([
      {
        name: "Rain",
        audio: "audio/uploads/rain.mp3",
        image: "",
        lyrics: "",
        artistIds: ["a2"],
        categoryIds: ["c1"],
        hidden: false,
      },
    ]);
  });

  it("changes a song and goes back to the same place in the list", async () => {
    const bodies = receive("put", "songs/s1");
    const { user, address } = openPage("/songs?q=on");
    await user.click(await screen.findByRole("link", { name: "One" }));
    const name = await screen.findByLabelText("Name");
    await user.clear(name);
    await user.type(name, "One more");
    await user.click(screen.getByRole("switch", { name: "Hide from the app" }));
    await user.click(save());
    await waitFor(() => expect(address()).toBe("/songs?q=on"));
    expect(bodies).toEqual([
      expect.objectContaining({ name: "One more", hidden: true, artistIds: ["a1"] }),
    ]);
  });

  it("shows which field the server refused", async () => {
    server.use(
      http.put(`${API}/admin/songs/s1`, () =>
        refuse(400, [{ field: "artistIds.0", message: "Not found" }]),
      ),
    );
    const { user } = openPage("/songs/s1");
    await user.type(await screen.findByLabelText("Name"), "!");
    await user.click(save());
    expect(await screen.findByText("The server did not accept this. Check it.")).toBeVisible();
    expect(screen.getByRole("combobox", { name: "Artists" })).toBeInvalid();
  });

  it("asks before changes are lost", async () => {
    const { user, address } = openPage("/songs/s1");
    await user.type(await screen.findByLabelText("Name"), "!");
    await user.click(screen.getByRole("link", { name: "Cancel" }));
    await user.click(await screen.findByRole("button", { name: "Stay" }));
    expect(address()).toBe("/songs/s1");
    expect(screen.getByLabelText("Name")).toHaveValue("One!");
    await user.click(screen.getByRole("link", { name: "Cancel" }));
    await user.click(await screen.findByRole("button", { name: "Leave" }));
    await waitFor(() => expect(address()).toBe("/songs"));
  });

  it("leaves without asking when nothing was changed", async () => {
    const { user, address } = openPage("/songs/s1");
    await screen.findByLabelText("Name");
    await user.click(screen.getByRole("link", { name: "Cancel" }));
    await waitFor(() => expect(address()).toBe("/songs"));
  });

  it("deletes the song from its own page", async () => {
    let calls = 0;
    server.use(
      http.delete(`${API}/admin/songs/s1`, () => {
        calls += 1;
        return ok();
      }),
    );
    const { user, address } = openPage("/songs/s1");
    await user.click(await screen.findByRole("button", { name: "Delete" }));
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(address()).toBe("/songs"));
    expect(calls).toBe(1);
  });

  it("says that the song does not exist", async () => {
    server.use(http.get(`${API}/admin/songs/s7`, () => refuse(404)));
    openPage("/songs/s7");
    expect(await screen.findByRole("alert")).toHaveTextContent("It may have been deleted.");
  });
});

describe("an upload", () => {
  const png = (size: number) => new File([new Uint8Array(size)], "a.png", { type: "image/png" });

  it("refuses a file that is too large before sending it", async () => {
    const { user } = openPage("/artists/new");
    await screen.findByLabelText("Name");
    await user.upload(screen.getByTestId("file-image"), png(5 * 1024 * 1024 + 1));
    expect(await screen.findByText("The file is larger than 5 MB.")).toBeVisible();
  });

  it("says when the server cannot use the file", async () => {
    server.use(http.post(`${API}/admin/uploads/image`, () => refuse(415)));
    const { user } = openPage("/artists/new");
    await screen.findByLabelText("Name");
    await user.upload(screen.getByTestId("file-image"), png(10));
    expect(await screen.findByText("This type of file cannot be used.")).toBeVisible();
    expect(save()).toBeEnabled();
  });

  it("can be stopped, and nothing is saved meanwhile", async () => {
    server.use(http.post(`${API}/admin/uploads/image`, () => new Promise<never>(() => undefined)));
    const { user } = openPage("/artists/new");
    await screen.findByLabelText("Name");
    await user.upload(screen.getByTestId("file-image"), png(10));
    const stop = await screen.findByRole("button", { name: "Cancel upload" });
    expect(save()).toBeDisabled();
    await user.click(stop);
    expect(await screen.findByRole("button", { name: "Upload a file" })).toBeVisible();
    expect(save()).toBeEnabled();
    expect(screen.queryByText(/cannot be reached/)).toBeNull();
  });
});

describe("the form of an album", () => {
  it("keeps the order that the songs are put in", async () => {
    const bodies = receive("put", "albums/b1");
    server.use(http.get(`${API}/admin/albums`, () => ok({ data: [album], total: 1 })));
    const { user } = openPage("/albums/b1");
    await user.click(await screen.findByRole("button", { name: "Move Three up" }));
    await user.click(screen.getByRole("button", { name: "Remove One" }));
    await user.click(save());
    await waitFor(() =>
      expect(bodies).toEqual([expect.objectContaining({ artistId: "a1", songIds: ["s3", "s2"] })]),
    );
  });

  it("has one artist, who must be removed before another is chosen", async () => {
    const { user } = openPage("/albums/b1");
    const remove = await screen.findByRole("button", { name: "Remove An" });
    expect(screen.queryByRole("option", { name: "Bình" })).toBeNull();
    await user.click(remove);
    await user.click(screen.getByRole("combobox", { name: "Artist" }));
    await user.click(await screen.findByRole("option", { name: "Bình" }));
    expect(screen.getByRole("button", { name: "Remove Bình" })).toBeVisible();
  });
});
