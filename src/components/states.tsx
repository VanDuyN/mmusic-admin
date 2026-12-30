import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { errorKey } from "@/api/errors";
import { Button } from "./ui/button";

interface MessageProps {
  title: string;
  text: string;
  children?: ReactNode;
}

/** Says why there is nothing here, and what to do about it. */
export function Message({ title, text, children }: MessageProps) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-lg border px-6 py-10">
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="max-w-prose text-muted">{text}</p>
      {children}
    </div>
  );
}

export function LoadError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { t } = useTranslation();
  return (
    <div role="alert">
      <Message title={t("errors.title")} text={t(errorKey(error))}>
        <Button variant="outline" onClick={onRetry}>
          {t("common.retry")}
        </Button>
      </Message>
    </div>
  );
}

export function Loading({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <div role="status">
      <span className="sr-only">{t("common.loading")}</span>
      {children}
    </div>
  );
}
