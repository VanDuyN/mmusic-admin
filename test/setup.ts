import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { toast } from "sonner";
import { afterAll, afterEach, beforeAll, beforeEach, vi } from "vitest";
import { useSession } from "@/api/session";
import i18n from "@/i18n";
import { server } from "./server";

// What jsdom does not have and Radix asks for.
vi.stubGlobal(
  "ResizeObserver",
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
);
window.scrollTo = () => undefined;

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
beforeEach(async () => {
  await i18n.changeLanguage("en");
});
afterEach(() => {
  cleanup();
  toast.dismiss();
  server.resetHandlers();
  useSession.getState().signOut();
  localStorage.clear();
});
afterAll(() => server.close());
