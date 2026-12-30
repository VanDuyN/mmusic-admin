import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { getStats } from "@/api/admin";
import type { Stats, TopSong } from "@/api/types";
import { Cover } from "@/components/cover";
import { PageHeader } from "@/components/page-header";
import { LoadError, Loading } from "@/components/states";
import { Select } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { formatNumber } from "@/lib/format";
import { useListParams } from "@/lib/list-params";
import { SignUpChart } from "./sign-up-chart";

const periods = ["30", "7", "90"] as const;
const kinds = ["songs", "artists", "albums", "categories"] as const;

export function OverviewPage() {
  const { t } = useTranslation();
  const list = useListParams();
  const periodId = useId();
  const days = list.choice("days", periods);
  const { data, error, refetch } = useQuery({
    queryKey: ["stats", days],
    queryFn: () => getStats(Number(days)),
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <PageHeader title={t("overview.title")} />
      {error ? (
        <LoadError error={error} onRetry={() => void refetch()} />
      ) : !data ? (
        <Loading>
          <div className="grid gap-8 lg:grid-cols-[2fr_3fr]">
            <Skeleton className="h-64" />
            <Skeleton className="h-64" />
          </div>
        </Loading>
      ) : (
        <div className="space-y-10">
          <div className="grid items-start gap-x-10 gap-y-10 lg:grid-cols-[2fr_3fr]">
            <Amounts stats={data} />
            <section>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold">{t("overview.signUps")}</h2>
                <div>
                  <label htmlFor={periodId} className="sr-only">
                    {t("overview.period")}
                  </label>
                  <Select
                    id={periodId}
                    value={days}
                    onChange={({ target }) =>
                      list.set("days", target.value === periods[0] ? "" : target.value)
                    }
                  >
                    {["7", "30", "90"].map((value) => (
                      <option key={value} value={value}>
                        {t("overview.days", { count: Number(value) })}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
              <SignUpChart signUps={data.signUps} />
            </section>
          </div>
          <div className="grid items-start gap-10 md:grid-cols-2">
            <TopSongs
              title={t("overview.mostPlayed")}
              empty={t("overview.nothingPlayed")}
              songs={data.mostPlayed}
              count="plays"
            />
            <TopSongs
              title={t("overview.mostLiked")}
              empty={t("overview.nothingLiked")}
              songs={data.mostLiked}
              count="favourites"
            />
          </div>
        </div>
      )}
    </>
  );
}

function Amounts({ stats }: { stats: Stats }) {
  const { t } = useTranslation();
  const rows = [
    ...kinds.map((kind) => ({
      kind,
      total: stats[kind].total,
      off: stats[kind].hidden,
      offUrl: `/${kind}?visibility=hidden`,
    })),
    {
      kind: "users" as const,
      total: stats.users.total,
      off: stats.users.locked,
      offUrl: "/users?status=locked",
    },
  ];
  const listening = (["plays", "favourites", "playlists"] as const).map((key) =>
    t(`overview.${key}`, { count: stats[key], shown: formatNumber(stats[key]) }),
  );
  const link = "text-primary underline-offset-4 hover:underline";
  return (
    <section>
      <h2 className="mb-3 text-base font-semibold">{t("overview.amounts")}</h2>
      <table className="w-full">
        <thead className="text-muted">
          <tr>
            <td />
            <th scope="col" className="pb-2 text-right font-medium">
              {t("overview.total")}
            </th>
            <th scope="col" className="pb-2 pl-3 text-right font-medium">
              {t("overview.hiddenOrLocked")}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ kind, total, off, offUrl }) => (
            <tr key={kind} className="border-t">
              <th scope="row" className="h-10 text-left font-normal">
                <Link to={`/${kind}`} className={link}>
                  {t(`nav.${kind}`)}
                </Link>
              </th>
              <td className="text-right tabular-nums">{formatNumber(total)}</td>
              <td className="pl-3 text-right tabular-nums">
                {off > 0 ? (
                  <Link to={offUrl} className={link}>
                    {formatNumber(off)}
                  </Link>
                ) : (
                  <span className="text-muted">0</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <h3 className="mt-6 mb-1 font-medium">{t("overview.listening")}</h3>
      <p className="text-muted">{listening.join(", ")}</p>
    </section>
  );
}

interface TopSongsProps {
  title: string;
  empty: string;
  songs: TopSong[];
  count: "plays" | "favourites";
}

function TopSongs({ title, empty, songs, count }: TopSongsProps) {
  const { t } = useTranslation();
  return (
    <section>
      <h2 className="mb-3 text-base font-semibold">{title}</h2>
      {songs.length === 0 ? (
        <p className="text-muted">{empty}</p>
      ) : (
        <ol className="divide-y border-y">
          {songs.map((song, index) => (
            <li key={song.id} className="flex h-13 items-center gap-3">
              <span className="w-5 text-right text-muted tabular-nums">{index + 1}</span>
              <Cover path={song.image} />
              <Link
                to={`/songs/${encodeURIComponent(song.id)}`}
                className="min-w-0 flex-1 truncate hover:underline"
              >
                {song.name}
              </Link>
              {song.hidden && <span className="text-warning">{t("common.hidden")}</span>}
              <span className="text-muted tabular-nums">
                {t(`overview.${count}`, {
                  count: song[count],
                  shown: formatNumber(song[count]),
                })}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
