import { useQuery } from "@tanstack/react-query";
import { Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router";
import { toast } from "sonner";
import { errorKey } from "@/api/errors";
import { itemQuery, listQuery, useRefreshAll, useSetHidden } from "@/api/queries";
import type { Items, Kind, Reference } from "@/api/types";
import { Cover } from "@/components/cover";
import { type Column, DataList } from "@/components/data-list";
import { Choice, FilterChip, SearchBox } from "@/components/list-controls";
import { PageHeader } from "@/components/page-header";
import { Message } from "@/components/states";
import { VisibilityStatus } from "@/components/status";
import { Button } from "@/components/ui/button";
import { type ListParams, PAGE_SIZE, useListParams } from "@/lib/list-params";
import { DeleteDialog } from "./delete-dialog";

const visibilities = ["all", "visible", "hidden"] as const;
const sorts = ["newest", "name"] as const;
const songSorts = ["newest", "name", "plays", "favourites"] as const;

interface CatalogListProps<K extends Kind> {
  kind: K;
  /** Between the name and the status. */
  columns: Column<Items[K]>[];
  /** Below the name. */
  subtitle?: (item: Items[K]) => string;
}

export function CatalogList<K extends Kind>({ kind, columns, subtitle }: CatalogListProps<K>) {
  const { t } = useTranslation();
  /** Not generic, so that the keys of the texts can be checked. */
  const texts: Kind = kind;
  const list = useListParams();
  const { search } = useLocation();
  const [toDelete, setToDelete] = useState<Items[K]>();
  const refreshAll = useRefreshAll();

  const sort = list.choice("sort", kind === "songs" ? songSorts : sorts);
  const visibility = list.choice("visibility", visibilities);
  const q = list.text("q");
  const artistId = kind === "songs" || kind === "albums" ? list.text("artistId") : "";
  const categoryId = kind === "songs" ? list.text("categoryId") : "";
  const query = useQuery(
    listQuery(kind, {
      q: q || undefined,
      sort,
      visibility,
      artistId: artistId || undefined,
      categoryId: categoryId || undefined,
      limit: PAGE_SIZE,
      offset: (list.page - 1) * PAGE_SIZE,
    }),
  );

  const nameColumn: Column<Items[K]> = {
    key: "name",
    header: t("fields.name"),
    className: "min-w-48",
    cell: (item) => (
      <div className="flex items-center gap-3">
        <Cover path={item.image} person={kind === "artists"} />
        <div className="min-w-0">
          <Link
            to={`/${kind}/${encodeURIComponent(item.id)}`}
            // To come back to the same place in the list.
            state={{ list: search }}
            className="line-clamp-2 font-medium break-words hover:underline"
          >
            {item.name}
          </Link>
          {subtitle && <p className="line-clamp-1 break-all text-muted">{subtitle(item)}</p>}
        </div>
      </div>
    ),
  };
  const lastColumns: Column<Items[K]>[] = [
    {
      key: "status",
      header: t("common.status"),
      className: "hidden sm:table-cell w-28",
      cell: ({ hidden }) => <VisibilityStatus hidden={hidden} />,
    },
    {
      key: "actions",
      header: t("common.actions"),
      className: "w-24 text-right",
      cell: (item) => (
        <div className="flex justify-end">
          <HideButton kind={kind} item={item} />
          <Button
            variant="dangerGhost"
            size="icon"
            aria-label={t("item.deleteOf", { name: item.name })}
            title={t("common.delete")}
            onClick={() => setToDelete(item)}
          >
            <Trash2 aria-hidden />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title={t(`${texts}.title`)}>
        <AddLink kind={kind} />
      </PageHeader>
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-3">
        <SearchBox list={list} />
        <Choice
          list={list}
          name="visibility"
          label={t("list.visibility")}
          options={[
            ["all", t("common.all")],
            ["visible", t("common.visible")],
            ["hidden", t("common.hidden")],
          ]}
        />
        <SortChoice kind={kind} list={list} />
        {artistId && <ReferenceFilter kind="artists" id={artistId} list={list} />}
        {categoryId && <ReferenceFilter kind="categories" id={categoryId} list={list} />}
      </div>
      <DataList
        label={t(`${texts}.title`)}
        query={query}
        columns={[nameColumn, ...columns, ...lastColumns]}
        list={list}
        isFiltered={Boolean(q || artistId || categoryId || visibility !== "all")}
        empty={
          <Message title={t(`${texts}.empty`)} text={t(`${texts}.emptyHint`)}>
            <AddLink kind={kind} />
          </Message>
        }
      />
      {toDelete && (
        <DeleteDialog
          kind={kind}
          item={toDelete}
          onClose={() => setToDelete(undefined)}
          onDeleted={() => {
            setToDelete(undefined);
            refreshAll();
          }}
        />
      )}
    </>
  );
}

function AddLink({ kind }: { kind: Kind }): ReactNode {
  const { t } = useTranslation();
  return (
    <Button asChild>
      <Link to={`/${kind}/new`}>
        <Plus aria-hidden />
        {t(`${kind}.new`)}
      </Link>
    </Button>
  );
}

function SortChoice({ kind, list }: { kind: Kind; list: ListParams }) {
  const { t } = useTranslation();
  const forAll = [
    ["newest", t("list.newest")],
    ["name", t("list.name")],
  ] as const;
  const forSongs = [
    ...forAll,
    ["plays", t("list.plays")],
    ["favourites", t("list.favourites")],
  ] as const;
  const options = kind === "songs" ? forSongs : forAll;
  return <Choice<string> list={list} name="sort" label={t("list.sort")} options={options} />;
}

function ReferenceFilter(props: { kind: "artists" | "categories"; id: string; list: ListParams }) {
  const { kind, id, list } = props;
  const { t } = useTranslation();
  const { data } = useQuery(itemQuery(kind, id));
  const isArtist = kind === "artists";
  return (
    <FilterChip
      text={t(isArtist ? "list.byArtist" : "list.byCategory", { name: data?.name ?? "…" })}
      onRemove={() => list.set(isArtist ? "artistId" : "categoryId", "")}
    />
  );
}

function HideButton({ kind, item }: { kind: Kind; item: Reference }) {
  const { t } = useTranslation();
  const { mutate, isPending } = useSetHidden(kind);
  const { id, name, hidden } = item;
  return (
    <Button
      variant="ghost"
      size="icon"
      disabled={isPending}
      aria-label={t(hidden ? "item.showOf" : "item.hideOf", { name })}
      title={t(hidden ? "common.show" : "common.hide")}
      onClick={() =>
        mutate(
          { id, hidden: !hidden },
          {
            onSuccess: () =>
              toast.success(t(hidden ? "item.nowVisible" : "item.nowHidden", { name })),
            onError: (error) => toast.error(t(errorKey(error))),
          },
        )
      }
    >
      {hidden ? <Eye aria-hidden /> : <EyeOff aria-hidden />}
    </Button>
  );
}
