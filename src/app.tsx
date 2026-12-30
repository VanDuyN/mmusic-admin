import { QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { type DataRouter, RouterProvider } from "react-router";
import { Toaster } from "sonner";
import { createQueryClient } from "./api/queries";
import { followOtherTabs, useSession } from "./api/session";

export function App({ router }: { router: DataRouter }) {
  const [queryClient] = useState(createQueryClient);
  const isSignedIn = useSession(({ token }) => token !== null);

  useEffect(followOtherTabs, []);
  useEffect(() => {
    // The next person must not see what this one loaded.
    if (!isSignedIn) queryClient.clear();
  }, [isSignedIn, queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster theme="dark" position="bottom-right" closeButton />
    </QueryClientProvider>
  );
}
