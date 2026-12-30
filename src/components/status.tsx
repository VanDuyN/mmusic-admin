import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

/** Written out, so that the colour is never the only sign. */
export function Status({ off, children }: { off: boolean; children: string }) {
  return (
    <span className={cn("whitespace-nowrap", off ? "text-warning" : "text-muted")}>{children}</span>
  );
}

export function VisibilityStatus({ hidden }: { hidden: boolean }) {
  const { t } = useTranslation();
  return <Status off={hidden}>{hidden ? t("common.hidden") : t("common.visible")}</Status>;
}
