import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useParams } from "react-router";
import { toast } from "sonner";
import { getUser, setLocked } from "@/api/admin";
import { errorKey } from "@/api/errors";
import { useRefreshAll } from "@/api/queries";
import type { UserDetail } from "@/api/types";
import { Cover } from "@/components/cover";
import { PageHeader } from "@/components/page-header";
import { LoadError, Loading } from "@/components/states";
import { Status } from "@/components/status";
import { AlertDialog } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateTime, formatNumber } from "@/lib/format";

export function UserPage() {
  const { t } = useTranslation();
  const { id = "" } = useParams();
  const { state } = useLocation();
  const search: unknown = state?.list;
  const { data, error, refetch } = useQuery({
    queryKey: ["users", "item", id],
    queryFn: () => getUser(id),
  });
  return (
    <div className="max-w-2xl">
      <Link
        to={`/users${typeof search === "string" ? search : ""}`}
        className="mb-3 inline-flex items-center gap-2 text-muted hover:text-foreground"
      >
        <ArrowLeft aria-hidden className="size-4" />
        {t("common.back")}
      </Link>
      {error ? (
        <>
          <PageHeader title={t("users.account")} />
          <LoadError error={error} onRetry={() => void refetch()} />
        </>
      ) : data ? (
        <Detail user={data} />
      ) : (
        <Loading>
          <Skeleton className="mb-6 h-8 w-56" />
          <Skeleton className="h-72" />
        </Loading>
      )}
    </div>
  );
}

function Detail({ user }: { user: UserDetail }) {
  const { t } = useTranslation();
  const [isAsking, setIsAsking] = useState(false);
  const refreshAll = useRefreshAll();
  const { mutate, isPending } = useMutation({
    mutationFn: (locked: boolean) => setLocked(user.id, locked),
    onSuccess: ({ name, locked }) => {
      toast.success(t(locked ? "users.nowLocked" : "users.nowUnlocked", { name }));
      refreshAll();
    },
    onError: (error) => toast.error(t(errorKey(error))),
    onSettled: () => setIsAsking(false),
  });
  const { name, email, image, role, locked, createdAt } = user;
  const facts: [string, ReactNode][] = [
    [
      t("common.status"),
      <Status key="status" off={locked}>
        {t(locked ? "users.locked" : "users.active")}
      </Status>,
    ],
    [t("users.role"), t(`users.${role}`)],
    [t("users.createdAt"), formatDateTime(createdAt) || t("users.unknownDate")],
    [t("users.sessions"), formatNumber(user.sessions)],
    [t("users.favourites"), formatNumber(user.favourites)],
    [t("users.playlists"), formatNumber(user.playlists)],
  ];

  return (
    <>
      <PageHeader title={name}>
        {role !== "admin" &&
          (locked ? (
            <Button variant="outline" disabled={isPending} onClick={() => mutate(false)}>
              {t("users.unlock")}
            </Button>
          ) : (
            <Button variant="danger" onClick={() => setIsAsking(true)}>
              {t("users.lock")}
            </Button>
          ))}
      </PageHeader>
      <div className="mb-6 flex items-center gap-4">
        <Cover path={image} person className="size-14" />
        <p className="min-w-0 break-all text-muted">{email}</p>
      </div>
      <dl className="divide-y border-y">
        {facts.map(([term, value]) => (
          <div key={term} className="flex min-h-11 items-center justify-between gap-4 py-2">
            <dt className="text-muted">{term}</dt>
            <dd className="text-right tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 max-w-prose text-muted">{t("users.private")}</p>
      {role === "admin" && <p className="mt-3 max-w-prose text-muted">{t("users.adminHint")}</p>}
      <AlertDialog
        open={isAsking}
        onClose={() => setIsAsking(false)}
        title={t("users.lockTitle", { name })}
        text={t("users.lockText")}
        cancel={t("common.cancel")}
      >
        <Button variant="danger" disabled={isPending} onClick={() => mutate(true)}>
          {t("users.lock")}
        </Button>
      </AlertDialog>
    </>
  );
}
