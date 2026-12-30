import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { errorKey, statusOf } from "@/api/errors";
import { useDeleteItem } from "@/api/queries";
import type { Kind, Reference } from "@/api/types";
import { AlertDialog } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

interface DeleteDialogProps {
  kind: Kind;
  item: Reference;
  onClose: () => void;
  onDeleted: () => void;
}

export function DeleteDialog({ kind, item, onClose, onDeleted }: DeleteDialogProps) {
  const { t } = useTranslation();
  const { mutate, isPending } = useDeleteItem(kind);
  const { name } = item;

  function confirm() {
    mutate(item.id, {
      onSuccess: () => {
        toast.success(t("item.deleted", { name }));
        onDeleted();
      },
      onError: (error) => {
        const isInUse = kind === "artists" && statusOf(error) === 409;
        toast.error(t(isInUse ? "item.artistInUse" : errorKey(error)));
        onClose();
      },
    });
  }

  return (
    <AlertDialog
      open
      onClose={onClose}
      title={t("item.deleteTitle", { name })}
      text={t(`item.deleteText.${kind}`)}
      cancel={t("common.cancel")}
    >
      <Button variant="danger" disabled={isPending} onClick={confirm}>
        {t("common.delete")}
      </Button>
    </AlertDialog>
  );
}
