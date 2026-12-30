import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import type { Album, Artist, Category, Me, Song, Stats, UserDetail } from "@/api/types";

export const API = "http://api.test";
// jsdom asks other origins for permission, as a browser does.
const headers = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, content-type",
  "access-control-allow-methods": "GET, POST, PUT, PATCH, DELETE",
};
export const ok = (body: object = {}, status = 200) =>
  HttpResponse.json({ status: true, ...body }, { status, headers });
export const refuse = (status: number, errors?: { field: string; message: string }[]) =>
  HttpResponse.json({ status: false, success: "No", errors }, { status, headers });

export const me: Me = { id: "u1", name: "Lan", email: "lan@example.com", image: "", role: "admin" };

export const artist = (id: string, name: string): Artist => ({
  id,
  name,
  title: "",
  image: "",
  hidden: false,
  songs: 2,
  albums: 0,
});
export const category: Category = {
  id: "c1",
  name: "Calm",
  title: "",
  image: "",
  hidden: false,
  songs: 3,
};
export const song = (id: string, name: string, more: Partial<Song> = {}): Song => ({
  id,
  name,
  audio: `audio/${id}.mp3`,
  image: "",
  lyrics: "",
  hidden: false,
  plays: 12,
  favourites: 3,
  artists: [{ id: "a1", name: "An", hidden: false }],
  categories: [],
  ...more,
});
export const album: Album = {
  id: "b1",
  name: "First",
  title: "",
  image: "",
  hidden: false,
  plays: 5,
  artist: { id: "a1", name: "An", hidden: false },
  songs: ["One", "Two", "Three"].map((name, index) => ({
    id: `s${index + 1}`,
    name,
    hidden: false,
  })),
};
export const user: UserDetail = {
  id: "u2",
  name: "Minh",
  email: "minh@example.com",
  image: "",
  role: "user",
  locked: false,
  createdAt: "2026-12-01 08:15:00",
  favourites: 4,
  playlists: 2,
  sessions: 1,
};
export const stats: Stats = {
  songs: { total: 1200, hidden: 2 },
  artists: { total: 30, hidden: 0 },
  albums: { total: 8, hidden: 0 },
  categories: { total: 5, hidden: 0 },
  users: { total: 40, locked: 1 },
  plays: 3456,
  favourites: 1,
  playlists: 7,
  mostLiked: [],
  mostPlayed: [{ id: "s1", name: "One", image: "", hidden: false, plays: 99, favourites: 1 }],
  signUps: [
    { day: "2026-12-29", count: 0 },
    { day: "2026-12-30", count: 3 },
  ],
};

/** The server as it is when nothing is wrong. */
export const server = setupServer(
  http.options(`${API}/*`, () => new HttpResponse(null, { status: 204, headers })),
  http.get(`${API}/admin/me`, () => ok({ data: { ...me } })),
  http.post(`${API}/logout`, () => ok()),
  http.get(`${API}/admin/stats`, () => ok({ data: { ...stats } })),
  http.get(`${API}/admin/songs`, () =>
    ok({ data: [song("s1", "One"), song("s2", "Two")], total: 2 }),
  ),
  http.get(`${API}/admin/songs/s1`, () => ok({ data: song("s1", "One") })),
  http.get(`${API}/admin/artists`, () =>
    ok({ data: [artist("a1", "An"), artist("a2", "Bình")], total: 2 }),
  ),
  http.get(`${API}/admin/categories`, () => ok({ data: [category], total: 1 })),
  http.get(`${API}/admin/albums/b1`, () => ok({ data: album })),
  http.get(`${API}/admin/users`, () => ok({ data: [user], total: 1 })),
  http.get(`${API}/admin/users/u2`, () => ok({ data: user })),
);
