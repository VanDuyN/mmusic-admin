import { keepPreviousData, QueryClient, useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteItem, getItem, listItems, type Query, setHidden } from "./admin";
import { statusOf } from "./errors";
import type { Kind } from "./types";

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 10_000,
        // An answer that says no will say it again.
        retry: (failures, error) => failures < 2 && (statusOf(error) ?? 500) >= 500,
      },
    },
  });
}

export const listQuery = <K extends Kind>(kind: K, params: Query) => ({
  queryKey: [kind, "list", params],
  queryFn: ({ signal }: { signal: AbortSignal }) => listItems(kind, params, signal),
  placeholderData: keepPreviousData,
});

export const itemQuery = <K extends Kind>(kind: K, id: string) => ({
  queryKey: [kind, "item", id],
  queryFn: () => getItem(kind, id),
});

/** What a form starts from: always asked for anew, and never changed while somebody types. */
export const editQuery = <K extends Kind>(kind: K, id: string) => ({
  queryKey: ["edit", kind, id],
  queryFn: () => getItem(kind, id),
  gcTime: 0,
  staleTime: Number.POSITIVE_INFINITY,
});

/** Names and counts of one kind show in the others, so everything on screen is asked for again. */
export function useRefreshAll() {
  const queryClient = useQueryClient();
  return () =>
    void queryClient.invalidateQueries({ predicate: ({ queryKey }) => queryKey[0] !== "edit" });
}

export function useSetHidden(kind: Kind) {
  const refreshAll = useRefreshAll();
  return useMutation({
    mutationFn: ({ id, hidden }: { id: string; hidden: boolean }) => setHidden(kind, id, hidden),
    onSuccess: refreshAll,
  });
}

export function useDeleteItem(kind: Kind) {
  return useMutation({ mutationFn: (id: string) => deleteItem(kind, id) });
}
