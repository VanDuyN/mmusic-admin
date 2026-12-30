import { useTranslation } from "react-i18next";
import { Link, type RouteObject } from "react-router";
import { AppShell } from "./components/app-shell";
import { PageHeader } from "./components/page-header";
import { Message } from "./components/states";
import { Button } from "./components/ui/button";
import { LoginPage } from "./features/auth/login-page";
import { RequireAdmin } from "./features/auth/require-admin";
import { AlbumForm, ArtistForm, CategoryForm, SongForm } from "./features/catalog/forms";
import { AlbumsPage, ArtistsPage, CategoriesPage, SongsPage } from "./features/catalog/lists";
import { OverviewPage } from "./features/overview/overview-page";
import { UserPage } from "./features/users/user-page";
import { UsersPage } from "./features/users/users-page";

const catalog = [
  { path: "songs", List: SongsPage, Form: SongForm },
  { path: "artists", List: ArtistsPage, Form: ArtistForm },
  { path: "albums", List: AlbumsPage, Form: AlbumForm },
  { path: "categories", List: CategoriesPage, Form: CategoryForm },
];

export const routes: RouteObject[] = [
  {
    ErrorBoundary: Crashed,
    children: [
      { path: "/login", Component: LoginPage },
      {
        Component: RequireAdmin,
        children: [
          {
            path: "/",
            Component: AppShell,
            children: [
              {
                // Inside the shell, so that the menu still works.
                ErrorBoundary: Crashed,
                children: [
                  { index: true, Component: OverviewPage },
                  ...catalog.flatMap(({ path, List, Form }) => [
                    { path, Component: List },
                    { path: `${path}/new`, Component: Form },
                    { path: `${path}/:id`, Component: Form },
                  ]),
                  { path: "users", Component: UsersPage },
                  { path: "users/:id", Component: UserPage },
                  { path: "*", Component: NotFound },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
];

function NotFound() {
  const { t } = useTranslation();
  return (
    <>
      <PageHeader title={t("errors.notFound")} />
      <p className="mb-4 text-muted">{t("errors.notFoundHint")}</p>
      <Button asChild>
        <Link to="/">{t("errors.toOverview")}</Link>
      </Button>
    </>
  );
}

function Crashed() {
  const { t } = useTranslation();
  return (
    <div role="alert" className="mx-auto max-w-2xl p-6">
      <Message title={t("errors.crashed")} text={t("errors.server")}>
        <Button onClick={() => window.location.reload()}>{t("errors.reload")}</Button>
      </Message>
    </div>
  );
}
