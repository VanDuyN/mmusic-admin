import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import type { Reference } from "@/api/types";
import type { Column } from "@/components/data-list";
import { formatNumber } from "@/lib/format";
import { CatalogList } from "./catalog-list";

const number = "text-right tabular-nums w-24";
const names = (items: Reference[]) => items.map(({ name }) => name).join(", ");

/** A count that leads to what was counted. */
function CountLink({ to, count }: { to: string; count: number }): ReactNode {
  if (count === 0) return <span className="text-muted">0</span>;
  return (
    <Link to={to} className="text-primary underline-offset-4 hover:underline">
      {formatNumber(count)}
    </Link>
  );
}

const songsOf = (filter: "artistId" | "categoryId", id: string) =>
  `/songs?${new URLSearchParams({ [filter]: id })}`;

export function SongsPage() {
  const { t } = useTranslation();
  return (
    <CatalogList
      kind="songs"
      subtitle={(song) => names(song.artists)}
      columns={[
        {
          key: "categories",
          header: t("fields.categories"),
          className: "hidden lg:table-cell text-muted",
          cell: (song) => names(song.categories) || t("common.none"),
        },
        {
          key: "plays",
          header: t("fields.plays"),
          className: `hidden md:table-cell ${number}`,
          cell: (song) => formatNumber(song.plays),
        },
        {
          key: "favourites",
          header: t("fields.favourites"),
          className: `hidden md:table-cell ${number}`,
          cell: (song) => formatNumber(song.favourites),
        },
      ]}
    />
  );
}

export function ArtistsPage() {
  const { t } = useTranslation();
  return (
    <CatalogList
      kind="artists"
      columns={[
        {
          key: "songs",
          header: t("fields.songs"),
          className: number,
          cell: ({ id, songs }) => <CountLink to={songsOf("artistId", id)} count={songs} />,
        },
        {
          key: "albums",
          header: t("fields.albums"),
          className: `hidden sm:table-cell ${number}`,
          cell: ({ id, albums }) => (
            <CountLink to={`/albums?${new URLSearchParams({ artistId: id })}`} count={albums} />
          ),
        },
      ]}
    />
  );
}

export function AlbumsPage() {
  const { t } = useTranslation();
  return (
    <CatalogList
      kind="albums"
      subtitle={(album) => album.artist.name}
      columns={[
        {
          key: "songs",
          header: t("fields.songs"),
          className: `hidden sm:table-cell ${number}`,
          cell: (album) => formatNumber(album.songs.length),
        },
        {
          key: "plays",
          header: t("fields.plays"),
          className: `hidden md:table-cell ${number}`,
          cell: (album) => formatNumber(album.plays),
        },
      ]}
    />
  );
}

export function CategoriesPage() {
  const { t } = useTranslation();
  const songs: Column<{ id: string; songs: number }> = {
    key: "songs",
    header: t("fields.songs"),
    className: number,
    cell: ({ id, songs: count }) => <CountLink to={songsOf("categoryId", id)} count={count} />,
  };
  return <CatalogList kind="categories" columns={[songs]} />;
}
