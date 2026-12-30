import type { UseQueryResult } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { type ReactNode, useEffect } from "react";
import { useTranslation } from "react-i18next";
import type { Page } from "@/api/types";
import { formatNumber } from "@/lib/format";
import { type ListParams, PAGE_SIZE } from "@/lib/list-params";
import { cn } from "@/lib/utils";
import { Loading, LoadError, Message } from "./states";
import { Button } from "./ui/button";
import { Skeleton } from "./ui/skeleton";

export interface Column<T> {
  key: string;
  header: string;
  cell: (item: T) => ReactNode;
  /** Where the column is shown, and how its cells look. */
  className?: string;
}

interface DataListProps<T> {
  label: string;
  query: UseQueryResult<Page<T>>;
  /** The first names the row. */
  columns: Column<T>[];
  list: ListParams;
  isFiltered: boolean;
  /** Shown when there is nothing at all, not even without filters. */
  empty: ReactNode;
}

export function DataList<T extends { id: string }>(props: DataListProps<T>) {
  const { label, query, columns, list, isFiltered, empty } = props;
  const { t } = useTranslation();
  const { data, error, isPlaceholderData } = query;
  const lastPage = Math.max(1, Math.ceil((data?.total ?? 0) / PAGE_SIZE));
  const isBeyond = data !== undefined && !isPlaceholderData && list.page > lastPage;

  // The last item of the last page was deleted, or the address is an old one.
  useEffect(() => {
    if (isBeyond) list.setPage(lastPage, { replace: true });
  });

  if (error) return <LoadError error={error} onRetry={() => void query.refetch()} />;
  if (!data || isBeyond) return <ListSkeleton />;
  if (data.total === 0) {
    if (!isFiltered) return empty;
    return (
      <Message title={t("list.nothingFound")} text={t("list.nothingFoundHint")}>
        <Button variant="outline" onClick={list.clear}>
          {t("common.clearFilters")}
        </Button>
      </Message>
    );
  }

  return (
    <div aria-busy={isPlaceholderData} className={cn(isPlaceholderData && "opacity-60")}>
      <div className="relative overflow-x-auto rounded-lg border">
        <table aria-label={label} className="w-full text-left">
          <thead className="bg-surface text-muted">
            <tr>
              {columns.map(({ key, header, className }) => (
                <th key={key} scope="col" className={cn("h-10 px-3 font-medium", className)}>
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.data.map((item) => (
              <tr
                key={item.id}
                className="border-t transition-colors duration-150 hover:bg-surface"
              >
                {columns.map(({ key, cell, className }, index) => {
                  const Cell = index === 0 ? "th" : "td";
                  return (
                    <Cell
                      key={key}
                      scope={index === 0 ? "row" : undefined}
                      className={cn("h-13 px-3 py-1.5 font-normal", className)}
                    >
                      {cell(item)}
                    </Cell>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination list={list} total={data.total} lastPage={lastPage} />
    </div>
  );
}

function Pagination(props: { list: ListParams; total: number; lastPage: number }) {
  const { list, total, lastPage } = props;
  const { t } = useTranslation();
  const from = (list.page - 1) * PAGE_SIZE + 1;
  const range = t("list.range", {
    from: formatNumber(from),
    to: formatNumber(Math.min(total, from + PAGE_SIZE - 1)),
    total: formatNumber(total),
  });
  return (
    <nav aria-label={t("list.pages")} className="mt-3 flex items-center justify-between gap-3">
      <p role="status" className="text-muted tabular-nums">
        {range}
      </p>
      {lastPage > 1 && (
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="icon"
            aria-label={t("list.previous")}
            disabled={list.page <= 1}
            onClick={() => list.setPage(list.page - 1)}
          >
            <ChevronLeft aria-hidden />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label={t("list.next")}
            disabled={list.page >= lastPage}
            onClick={() => list.setPage(list.page + 1)}
          >
            <ChevronRight aria-hidden />
          </Button>
        </div>
      )}
    </nav>
  );
}

function ListSkeleton() {
  return (
    <Loading>
      <div className="rounded-lg border">
        <div className="h-10 rounded-t-lg bg-surface" />
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className="flex h-13 items-center gap-3 border-t px-3">
            <Skeleton className="size-9" />
            <Skeleton className="h-4 w-48 max-w-1/2" />
          </div>
        ))}
      </div>
    </Loading>
  );
}
