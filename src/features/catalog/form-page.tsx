import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { type ReactNode, useCallback, useRef, useState } from "react";
import {
  Controller,
  type DefaultValues,
  type FieldValues,
  type Path,
  useForm,
  type UseFormReturn,
} from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import type { z } from "zod";
import { saveItem } from "@/api/admin";
import { errorKey, refusedFields } from "@/api/errors";
import { editQuery, useRefreshAll } from "@/api/queries";
import type { Inputs, Items, Kind } from "@/api/types";
import { PageHeader } from "@/components/page-header";
import { LoadError, Loading } from "@/components/states";
import { AlertDialog } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useUnsavedGuard } from "@/lib/use-unsaved-guard";
import { DeleteDialog } from "./delete-dialog";

export interface FormContext<V extends FieldValues> {
  form: UseFormReturn<V>;
  onBusy: (isBusy: boolean) => void;
}

interface FormPageProps<K extends Kind, V extends FieldValues> {
  kind: K;
  schema: z.ZodType<V, V>;
  toValues: (item?: Items[K]) => V;
  toInput: (values: V) => Inputs[K];
  /** The form field of an input field of the API that has another name. */
  fieldNames?: Record<string, Path<V>>;
  children: (context: FormContext<V>) => ReactNode;
}

/** Adds an item, or changes the one in the address. */
export function FormPage<K extends Kind, V extends FieldValues>(props: FormPageProps<K, V>) {
  const { id } = useParams();
  // Another item is another form.
  return id ? <EditPage key={id} id={id} {...props} /> : <ItemForm {...props} />;
}

function EditPage<K extends Kind, V extends FieldValues>(
  props: FormPageProps<K, V> & { id: string },
) {
  const { kind, id } = props;
  const { t } = useTranslation();
  /** Not generic, so that the keys of the texts can be checked. */
  const texts: Kind = kind;
  const { data, error, refetch } = useQuery({
    ...editQuery(kind, id),
    refetchOnWindowFocus: false,
  });
  if (data) return <ItemForm {...props} item={data} />;
  return (
    <div className="max-w-2xl">
      <PageHeader title={t(`${texts}.edit`)} />
      {error ? <LoadError error={error} onRetry={() => void refetch()} /> : <FormSkeleton />}
    </div>
  );
}

function ItemForm<K extends Kind, V extends FieldValues>(
  props: FormPageProps<K, V> & { item?: Items[K] },
) {
  const { kind, item, schema, toValues, toInput, fieldNames, children } = props;
  const { t } = useTranslation();
  const texts: Kind = kind;
  const navigate = useNavigate();
  const { state } = useLocation();
  const search: unknown = state?.list;
  const listUrl = `/${kind}${typeof search === "string" ? search : ""}`;

  const form = useForm<V, unknown, V>({
    resolver: zodResolver(schema),
    defaultValues: toValues(item) as DefaultValues<V>,
  });
  const { isDirty } = form.formState;
  const [uploads, setUploads] = useState(0);
  const onBusy = useCallback(
    (isBusy: boolean) => setUploads((count) => count + (isBusy ? 1 : -1)),
    [],
  );
  const [isDeleting, setIsDeleting] = useState(false);
  const isDone = useRef(false);
  const blocker = useUnsavedGuard(
    isDirty || uploads > 0,
    useCallback(() => isDone.current, []),
  );
  const refreshAll = useRefreshAll();
  const { mutate, isPending } = useMutation({
    mutationFn: (values: V) => saveItem(kind, toInput(values), item?.id),
  });

  function leave() {
    isDone.current = true;
    refreshAll();
    void navigate(listUrl);
  }

  function save(values: V) {
    mutate(values, {
      onSuccess: ({ name }) => {
        toast.success(t(item ? "item.saved" : `${texts}.created`, { name }));
        leave();
      },
      onError: (error) => {
        for (const field of refusedFields(error)) {
          // `artistIds.2` is a fault of the whole choice.
          const root = field.split(".")[0] ?? field;
          const target = fieldNames?.[root] ?? (root as Path<V>);
          if (target in values) form.setError(target, { message: "refused" });
        }
        toast.error(t(errorKey(error)));
      },
    });
  }

  return (
    <div className="max-w-2xl">
      <Link
        to={listUrl}
        className="mb-3 inline-flex items-center gap-2 text-muted hover:text-foreground"
      >
        <ArrowLeft aria-hidden className="size-4" />
        {t("common.back")}
      </Link>
      <PageHeader title={item ? t(`${texts}.edit`) : t(`${texts}.new`)}>
        {item && (
          <Button variant="outline" className="text-danger" onClick={() => setIsDeleting(true)}>
            {t("common.delete")}
          </Button>
        )}
      </PageHeader>
      <form
        noValidate
        className="space-y-6"
        onSubmit={(event) => void form.handleSubmit(save)(event)}
      >
        {children({ form, onBusy })}
        <Controller
          control={form.control}
          name={"hidden" as Path<V>}
          render={({ field }) => (
            <div className="flex items-start gap-3">
              <Switch
                id="hidden"
                aria-describedby="hidden-hint"
                checked={field.value}
                onCheckedChange={field.onChange}
              />
              <div>
                <label htmlFor="hidden" className="font-medium">
                  {t("fields.hidden")}
                </label>
                <p id="hidden-hint" className="text-[0.8125rem] text-muted">
                  {t("fields.hiddenHint")}
                </p>
              </div>
            </div>
          )}
        />
        <div className="sticky bottom-0 z-10 flex items-center gap-2 border-t bg-background py-4">
          <Button type="submit" disabled={isPending || uploads > 0}>
            {isPending ? t("common.saving") : t("common.save")}
          </Button>
          <Button variant="ghost" asChild>
            <Link to={listUrl}>{t("common.cancel")}</Link>
          </Button>
          {uploads > 0 && (
            <p role="status" className="text-muted">
              {t("upload.wait")}
            </p>
          )}
        </div>
      </form>
      <AlertDialog
        open={blocker.state === "blocked"}
        onClose={() => blocker.reset?.()}
        title={t("unsaved.title")}
        text={t("unsaved.text")}
        cancel={t("unsaved.stay")}
      >
        <Button variant="danger" onClick={() => blocker.proceed?.()}>
          {t("unsaved.leave")}
        </Button>
      </AlertDialog>
      {item && isDeleting && (
        <DeleteDialog
          kind={kind}
          item={item}
          onClose={() => setIsDeleting(false)}
          onDeleted={leave}
        />
      )}
    </div>
  );
}

function FormSkeleton() {
  return (
    <Loading>
      <div className="space-y-6">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-9" />
          </div>
        ))}
      </div>
    </Loading>
  );
}
