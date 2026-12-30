import { type ReactNode, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  const { t } = useTranslation();
  const heading = useRef<HTMLHeadingElement>(null);
  const app = t("app.name");

  useEffect(() => {
    document.title = `${title} · ${app}`;
  }, [title, app]);

  useEffect(() => {
    // The link that led here is gone: go on reading from the top of this page.
    if (document.activeElement === document.body) heading.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 ref={heading} tabIndex={-1} className="text-2xl font-semibold outline-none">
        {title}
      </h1>
      {children}
    </div>
  );
}
