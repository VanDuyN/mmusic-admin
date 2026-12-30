import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { Stats } from "@/api/types";
import { formatDay, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

/** One bar a day. The same numbers are in a table for who cannot see them. */
export function SignUpChart({ signUps }: { signUps: Stats["signUps"] }) {
  const { t } = useTranslation();
  const [active, setActive] = useState<string>();
  const total = signUps.reduce((sum, { count }) => sum + count, 0);
  const most = Math.max(1, ...signUps.map(({ count }) => count));
  const pointed = signUps.find(({ day }) => day === active);
  const first = signUps[0];
  const last = signUps.at(-1);

  return (
    <figure>
      <figcaption className="mb-3 text-muted tabular-nums">
        {pointed
          ? `${formatDay(pointed.day)}: ${formatNumber(pointed.count)}`
          : t("overview.signUpsTotal", {
              count: total,
              shown: formatNumber(total),
              days: signUps.length,
            })}
      </figcaption>
      <div aria-hidden>
        <div className="relative">
          <span className="absolute top-0 left-0 -translate-y-1/2 bg-background pr-1 text-xs text-muted tabular-nums">
            {formatNumber(most)}
          </span>
          <div className="flex h-44 items-end border-y" onPointerLeave={() => setActive(undefined)}>
            {signUps.map(({ day, count }) => (
              <div
                key={day}
                data-day={day}
                onPointerEnter={() => setActive(day)}
                // The whole height answers, not only the bar.
                className="flex h-full min-w-0 flex-1 items-end px-px"
              >
                <div
                  style={{ height: `${(count / most) * 100}%` }}
                  className={cn(
                    "mx-auto w-full max-w-6 rounded-t-xs",
                    day === active ? "bg-accent-light" : "bg-primary",
                    count > 0 && "min-h-0.5",
                  )}
                />
              </div>
            ))}
          </div>
        </div>
        <div className="mt-1 flex justify-between text-xs text-muted">
          <span>{first && formatDay(first.day)}</span>
          <span>{last && formatDay(last.day)}</span>
        </div>
      </div>
      <table className="sr-only">
        <caption>{t("overview.signUps")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("overview.day")}</th>
            <th scope="col">{t("overview.accounts")}</th>
          </tr>
        </thead>
        <tbody>
          {signUps.map(({ day, count }) => (
            <tr key={day}>
              <th scope="row">{formatDay(day)}</th>
              <td>{formatNumber(count)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
