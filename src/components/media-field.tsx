import { Upload } from "lucide-react";
import { type ChangeEvent, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { uploadFile, type UploadKind, uploadLimits } from "@/api/admin";
import { errorKey } from "@/api/errors";
import { mediaUrl } from "@/lib/env";
import { Cover } from "./cover";
import { Field } from "./field";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

interface MediaFieldProps {
  kind: UploadKind;
  label: string;
  value: string;
  onChange: (path: string) => void;
  error: string | undefined;
  /** True from the choice of a file until it is stored. */
  onBusy: (isBusy: boolean) => void;
  person?: boolean;
}

/** Uploads a file and keeps its path, which can also be filled in by hand. */
export function MediaField(props: MediaFieldProps) {
  const { kind, label, value, onChange, error, onBusy, person } = props;
  const { t } = useTranslation();
  const picker = useRef<HTMLInputElement>(null);
  const upload = useRef<AbortController>(undefined);
  const [percent, setPercent] = useState<number>();
  const [problem, setProblem] = useState<string>();
  useEffect(() => () => upload.current?.abort(), []);

  const { megabytes, maxBytes, extensions } = uploadLimits[kind];

  async function choose({ target }: ChangeEvent<HTMLInputElement>) {
    const file = target.files?.[0];
    // So that the same file can be chosen again after an error.
    target.value = "";
    if (!file) return;
    const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!extensions.includes(extension)) return setProblem(t("upload.wrongType"));
    if (file.size === 0) return setProblem(t("upload.empty"));
    if (file.size > maxBytes) return setProblem(t("upload.tooLarge", { max: megabytes }));

    const controller = new AbortController();
    upload.current = controller;
    setProblem(undefined);
    setPercent(0);
    onBusy(true);
    try {
      onChange(await uploadFile(kind, file, setPercent, controller.signal));
    } catch (failure) {
      if (!controller.signal.aborted) setProblem(t(errorKey(failure)));
    } finally {
      setPercent(undefined);
      onBusy(false);
    }
  }

  const isUploading = percent !== undefined;
  const isImage = kind === "image";
  return (
    <Field
      label={label}
      optional={isImage}
      hint={t(isImage ? "upload.imageHint" : "upload.audioHint")}
      error={problem ?? error}
    >
      {(control) => (
        <div className="flex items-start gap-3">
          {isImage && <Cover path={value} person={person} className="size-19" />}
          <div className="min-w-0 flex-1 space-y-2">
            <Input
              {...control}
              aria-label={`${label}: ${t("upload.path")}`}
              title={t("upload.path")}
              spellCheck={false}
              value={value}
              disabled={isUploading}
              onChange={(event) => {
                setProblem(undefined);
                onChange(event.target.value);
              }}
            />
            {isUploading ? (
              <div className="flex items-center gap-3">
                <progress
                  max={100}
                  value={percent}
                  aria-label={t("upload.progress", { percent })}
                  className="h-2 min-w-0 flex-1 accent-primary"
                />
                <span aria-hidden className="w-10 text-right text-muted tabular-nums">
                  {percent}%
                </span>
                <Button variant="outline" onClick={() => upload.current?.abort()}>
                  {t("upload.cancel")}
                </Button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="outline" onClick={() => picker.current?.click()}>
                  <Upload aria-hidden />
                  {t(value ? "upload.replace" : "upload.choose")}
                </Button>
                {!isImage && value && (
                  <audio
                    key={value}
                    controls
                    preload="none"
                    src={mediaUrl(value)}
                    aria-label={t("upload.preview")}
                    className="h-9 min-w-0 flex-1"
                  />
                )}
              </div>
            )}
            <input
              ref={picker}
              type="file"
              hidden
              data-testid={`file-${kind}`}
              accept={extensions.map((extension) => `.${extension}`).join(",")}
              onChange={(event) => void choose(event)}
            />
          </div>
        </div>
      )}
    </Field>
  );
}
