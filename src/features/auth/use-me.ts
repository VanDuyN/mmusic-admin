import { useQuery } from "@tanstack/react-query";
import { getMe } from "@/api/admin";

/** Who is signed in. Asked again now and then: the role may have been taken back. */
export function useMe() {
  return useQuery({ queryKey: ["me"], queryFn: getMe, staleTime: 5 * 60_000 });
}
