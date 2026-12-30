import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, Outlet, useLocation } from "react-router";
import { statusOf } from "@/api/errors";
import { useSession } from "@/api/session";
import { LoadError } from "@/components/states";
import { useMe } from "./use-me";

/** Lets only administrators through. The server checks every request as well. */
export function RequireAdmin() {
  const token = useSession((session) => session.token);
  const location = useLocation();
  if (token) return <CheckRole />;
  const from = location.pathname + location.search;
  return <Navigate to="/login" replace state={from === "/" ? undefined : { from }} />;
}

function CheckRole() {
  const { t } = useTranslation();
  const { data, error, refetch } = useMe();
  const signOut = useSession((session) => session.signOut);
  const isRefused = statusOf(error) === 403;

  useEffect(() => {
    if (isRefused) signOut();
  }, [isRefused, signOut]);

  if (isRefused) return null;
  if (data) return <Outlet />;
  if (error) {
    return (
      <main className="mx-auto max-w-lg p-6">
        <LoadError error={error} onRetry={() => void refetch()} />
      </main>
    );
  }
  return (
    <p role="status" className="grid min-h-dvh place-items-center text-muted">
      {t("common.loading")}
    </p>
  );
}
