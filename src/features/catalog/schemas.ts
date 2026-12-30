import { z } from "zod";
import type { TFunction } from "i18next";
import type {
  Album,
  AlbumInput,
  Artist,
  Category,
  DescribedInput,
  Song,
  SongInput,
} from "@/api/types";

/** The same limits as the server's. A message is a key, and a number after a colon. */
const NAME_MAX = 200;
const TITLE_MAX = 2_000;
const LYRICS_MAX = 30_000;
export const limits = { artists: 20, categories: 20, songs: 500 };

const text = (max: number) => z.string().trim().max(max, `tooLong:${max}`);
const name = text(NAME_MAX).min(1, "required");
const reference = z.object({ id: z.string(), name: z.string(), hidden: z.boolean() });
const references = (max: number) => z.array(reference).max(max, `tooMany:${max}`);
/** The server decides whether the file is there; this only catches a pasted address. */
const path = z
  .string()
  .trim()
  .refine((value) => !value.startsWith("/") && !value.includes("://"), "path");

const messages = ["required", "email", "tooLong", "tooMany", "pickOne", "refused", "path"] as const;

export function validationText(t: TFunction, message: string | undefined): string | undefined {
  if (!message) return undefined;
  const [key, max] = message.split(":");
  const known = messages.find((candidate) => candidate === key) ?? "refused";
  return t(`validation.${known}`, { max: Number(max) });
}

export const describedSchema = z.object({
  name,
  title: text(TITLE_MAX),
  image: path,
  hidden: z.boolean(),
});
export type DescribedValues = z.infer<typeof describedSchema>;

export const songSchema = z.object({
  name,
  audio: path.min(1, "required"),
  image: path,
  lyrics: text(LYRICS_MAX),
  artists: references(limits.artists).min(1, "pickOne"),
  categories: references(limits.categories),
  hidden: z.boolean(),
});
export type SongValues = z.infer<typeof songSchema>;

export const albumSchema = describedSchema.extend({
  artist: references(1).min(1, "pickOne"),
  songs: references(limits.songs),
});
export type AlbumValues = z.infer<typeof albumSchema>;

export const describedValues = (item?: Artist | Category): DescribedValues => ({
  name: item?.name ?? "",
  title: item?.title ?? "",
  image: item?.image ?? "",
  hidden: item?.hidden ?? false,
});
export const songValues = (song?: Song): SongValues => ({
  name: song?.name ?? "",
  audio: song?.audio ?? "",
  image: song?.image ?? "",
  lyrics: song?.lyrics ?? "",
  artists: song?.artists ?? [],
  categories: song?.categories ?? [],
  hidden: song?.hidden ?? false,
});
export const albumValues = (album?: Album): AlbumValues => ({
  name: album?.name ?? "",
  title: album?.title ?? "",
  image: album?.image ?? "",
  hidden: album?.hidden ?? false,
  artist: album ? [album.artist] : [],
  songs: album?.songs ?? [],
});

const ids = (items: { id: string }[]) => items.map(({ id }) => id);

export const toDescribedInput = (values: DescribedValues): DescribedInput => values;
export const toSongInput = ({ artists, categories, ...rest }: SongValues): SongInput => ({
  ...rest,
  artistIds: ids(artists),
  categoryIds: ids(categories),
});
export const toAlbumInput = ({ artist, songs, ...rest }: AlbumValues): AlbumInput => ({
  ...rest,
  artistId: artist[0]?.id ?? "",
  songIds: ids(songs),
});
