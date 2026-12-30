import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter } from "react-router";
import { useSession } from "@/api/session";
import { App } from "@/app";
import { routes } from "@/routes";

const HOUR = 3_600;

/** A token like the server's, made `age` seconds ago and good for an hour. */
export function makeToken(age = 0, id = "x"): string {
  const iat = Math.floor(Date.now() / 1000) - age;
  return `h.${btoa(JSON.stringify({ iat, exp: iat + HOUR, id }))}.s`;
}

export function openPage(path: string, options: { signedIn?: boolean } = {}) {
  if (options.signedIn !== false) useSession.getState().signIn(makeToken());
  const router = createMemoryRouter(routes, { initialEntries: ["/", path], initialIndex: 1 });
  const user = userEvent.setup();
  render(<App router={router} />);
  return {
    user,
    router,
    address: () => router.state.location.pathname + router.state.location.search,
  };
}
