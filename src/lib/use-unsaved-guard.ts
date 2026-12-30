import { useEffect } from "react";
import { useBlocker } from "react-router";
import { useSession } from "@/api/session";

/**
 * Asks before leaving a page with changes. `isDone` says that they were saved,
 * and is a function because that happens in the same moment as leaving.
 */
export function useUnsavedGuard(isDirty: boolean, isDone: () => boolean) {
  useEffect(() => {
    if (!isDirty) return;
    const ask = (event: BeforeUnloadEvent) => {
      if (!isDone()) event.preventDefault();
    };
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [isDirty, isDone]);

  return useBlocker(
    ({ currentLocation, nextLocation }) =>
      isDirty &&
      !isDone() &&
      // Without a session there is nothing to stay for.
      useSession.getState().token !== null &&
      currentLocation.pathname !== nextLocation.pathname,
  );
}
