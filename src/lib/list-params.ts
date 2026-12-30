import { useSearchParams } from "react-router";

export const PAGE_SIZE = 20;

/** The state of a list, kept in the address of the page. */
export function useListParams() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1);

  function change(edit: (next: URLSearchParams) => void, replace = false) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        edit(next);
        return next;
      },
      { replace },
    );
  }

  return {
    page,
    /** One of `allowed`, whose first is the default and does not show in the address. */
    choice<T extends string>(name: string, allowed: readonly [T, ...T[]]): T {
      const value = params.get(name);
      return allowed.find((option) => option === value) ?? allowed[0];
    },
    text: (name: string) => params.get(name) ?? "",
    /** Another filter gives another list, so it starts at the first page. */
    set(name: string, value: string, options?: { replace?: boolean }) {
      change((next) => {
        next.delete("page");
        if (value) next.set(name, value);
        else next.delete(name);
      }, options?.replace);
    },
    setPage(value: number, options?: { replace?: boolean }) {
      change((next) => {
        if (value > 1) next.set("page", String(value));
        else next.delete("page");
      }, options?.replace);
    },
    /** All but the order. */
    clear() {
      change((next) => {
        for (const name of [...next.keys()]) if (name !== "sort") next.delete(name);
      });
    },
  };
}
export type ListParams = ReturnType<typeof useListParams>;
