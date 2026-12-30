import {
  Disc3,
  LayoutDashboard,
  LogOut,
  type LucideIcon,
  Menu,
  MicVocal,
  Music,
  Tags,
  Users,
  X,
} from "lucide-react";
import { Dialog } from "radix-ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { NavLink, Outlet, ScrollRestoration } from "react-router";
import { logout } from "@/api/admin";
import { useSession } from "@/api/session";
import { useMe } from "@/features/auth/use-me";
import { cn } from "@/lib/utils";
import { LanguageSelect } from "./language-select";
import { Button } from "./ui/button";

const links = [
  { to: "/", key: "overview", icon: LayoutDashboard },
  { to: "/songs", key: "songs", icon: Music },
  { to: "/artists", key: "artists", icon: MicVocal },
  { to: "/albums", key: "albums", icon: Disc3 },
  { to: "/categories", key: "categories", icon: Tags },
  { to: "/users", key: "users", icon: Users },
] as const satisfies { to: string; key: string; icon: LucideIcon }[];

export function AppShell() {
  const { t } = useTranslation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  return (
    <div className="lg:grid lg:grid-cols-[14rem_minmax(0,1fr)]">
      <a
        href="#content"
        className="fixed top-2 left-2 z-50 -translate-y-20 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:translate-y-0"
      >
        {t("app.skip")}
      </a>
      <aside className="sticky top-0 hidden h-dvh border-r bg-sidebar lg:block">
        <Sidebar />
      </aside>
      <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-sidebar px-3 lg:hidden">
        <Dialog.Root open={isMenuOpen} onOpenChange={setIsMenuOpen}>
          <Dialog.Trigger asChild>
            <Button variant="ghost" size="icon" aria-label={t("app.menu")}>
              <Menu aria-hidden />
            </Button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-40 animate-in-fade bg-black/70" />
            <Dialog.Content
              aria-describedby={undefined}
              className="fixed inset-y-0 left-0 z-50 w-64 max-w-[85vw] animate-in-sheet border-r bg-sidebar"
            >
              <Dialog.Title className="sr-only">{t("app.menu")}</Dialog.Title>
              <Sidebar onNavigate={() => setIsMenuOpen(false)} />
              <Dialog.Close asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t("app.closeMenu")}
                  className="absolute top-3 right-2"
                >
                  <X aria-hidden />
                </Button>
              </Dialog.Close>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
        <img src="/logo.png" alt="" className="size-7" />
        <span className="font-semibold">{t("app.name")}</span>
      </header>
      <main id="content" tabIndex={-1} className="min-w-0 p-4 outline-none sm:p-6 lg:p-8">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
      <ScrollRestoration />
    </div>
  );
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useTranslation();
  const { data: me } = useMe();
  const { token, signOut } = useSession();

  function leave() {
    // The session here ends whether or not the server can be told.
    if (token) void logout(token).catch(() => undefined);
    signOut();
  }

  return (
    <div className="flex h-full flex-col overflow-y-auto p-3">
      <div className="mb-4 flex h-9 items-center gap-2 px-2">
        <img src="/logo.png" alt="" className="size-7" />
        <span className="font-semibold">{t("app.name")}</span>
      </div>
      <nav className="flex-1">
        <ul className="space-y-1">
          {links.map(({ to, key, icon: Icon }) => (
            <li key={key}>
              <NavLink
                to={to}
                end={to === "/"}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    "flex h-9 items-center gap-3 rounded-md px-2 transition-colors duration-150",
                    isActive
                      ? "bg-surface-strong font-medium text-accent-light"
                      : "text-muted hover:bg-surface-strong hover:text-foreground",
                  )
                }
              >
                <Icon aria-hidden className="size-4" />
                {t(`nav.${key}`)}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="mt-6 space-y-3 border-t pt-3">
        <p className="px-2 leading-snug">
          <span className="block truncate font-medium">{me?.name}</span>
          <span className="block truncate text-muted">{me?.email}</span>
        </p>
        <div className="flex items-center justify-between gap-2">
          <LanguageSelect />
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("nav.signOut")}
            title={t("nav.signOut")}
            onClick={leave}
          >
            <LogOut aria-hidden />
          </Button>
        </div>
      </div>
    </div>
  );
}
