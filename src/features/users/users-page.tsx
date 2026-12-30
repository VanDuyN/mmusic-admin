import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router";
import { listUsers } from "@/api/admin";
import type { User } from "@/api/types";
import { Cover } from "@/components/cover";
import { type Column, DataList } from "@/components/data-list";
import { Choice, SearchBox } from "@/components/list-controls";
import { PageHeader } from "@/components/page-header";
import { Message } from "@/components/states";
import { Status } from "@/components/status";
import { formatDateTime } from "@/lib/format";
import { PAGE_SIZE, useListParams } from "@/lib/list-params";

export function UsersPage() {
  const { t } = useTranslation();
  const list = useListParams();
  const { search } = useLocation();
  const status = list.choice("status", ["all", "active", "locked"]);
  const role = list.choice("role", ["all", "user", "admin"]);
  const sort = list.choice("sort", ["newest", "name"]);
  const q = list.text("q");
  const params = {
    q: q || undefined,
    status,
    role,
    sort,
    limit: PAGE_SIZE,
    offset: (list.page - 1) * PAGE_SIZE,
  };
  const query = useQuery({
    queryKey: ["users", "list", params],
    queryFn: ({ signal }) => listUsers(params, signal),
    placeholderData: keepPreviousData,
  });

  const columns: Column<User>[] = [
    {
      key: "account",
      header: t("users.account"),
      className: "min-w-48",
      cell: (user) => (
        <div className="flex items-center gap-3">
          <Cover path={user.image} person />
          <div className="min-w-0">
            <Link
              to={`/users/${encodeURIComponent(user.id)}`}
              state={{ list: search }}
              className="line-clamp-1 font-medium break-all hover:underline"
            >
              {user.name}
            </Link>
            <p className="line-clamp-1 break-all text-muted">{user.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: "role",
      header: t("users.role"),
      className: "hidden sm:table-cell w-36",
      cell: (user) => t(`users.${user.role}`),
    },
    {
      key: "createdAt",
      header: t("users.createdAt"),
      className: "hidden md:table-cell w-48 text-muted tabular-nums",
      cell: (user) => formatDateTime(user.createdAt) || t("users.unknownDate"),
    },
    {
      key: "status",
      header: t("common.status"),
      className: "w-36",
      cell: ({ locked }) => (
        <Status off={locked}>{t(locked ? "users.locked" : "users.active")}</Status>
      ),
    },
  ];

  return (
    <>
      <PageHeader title={t("users.title")} />
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-3">
        <SearchBox list={list} />
        <Choice
          list={list}
          name="status"
          label={t("common.status")}
          options={[
            ["all", t("common.all")],
            ["active", t("users.active")],
            ["locked", t("users.locked")],
          ]}
        />
        <Choice
          list={list}
          name="role"
          label={t("users.role")}
          options={[
            ["all", t("common.all")],
            ["user", t("users.user")],
            ["admin", t("users.admin")],
          ]}
        />
        <Choice
          list={list}
          name="sort"
          label={t("list.sort")}
          options={[
            ["newest", t("list.newest")],
            ["name", t("list.name")],
          ]}
        />
      </div>
      <DataList
        label={t("users.title")}
        query={query}
        columns={columns}
        list={list}
        isFiltered={Boolean(q || status !== "all" || role !== "all")}
        empty={<Message title={t("users.empty")} text={t("users.emptyHint")} />}
      />
    </>
  );
}
