import type { ComponentProps } from "react";
import {
  type Control,
  Controller,
  type FieldValues,
  type Path,
  type UseFormReturn,
  useWatch,
} from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Field } from "@/components/field";
import { MediaField } from "@/components/media-field";
import { ReferencePicker } from "@/components/reference-picker";
import { Input, Textarea } from "@/components/ui/input";
import { FormPage } from "./form-page";
import {
  albumSchema,
  type AlbumValues,
  albumValues,
  describedSchema,
  describedValues,
  limits,
  songSchema,
  songValues,
  toAlbumInput,
  toDescribedInput,
  toSongInput,
  validationText,
} from "./schemas";

interface BoundProps<V extends FieldValues> {
  control: Control<V, unknown, V>;
  name: Path<V>;
  label: string;
}

function TextField<V extends FieldValues>(
  props: BoundProps<V> & { optional?: boolean; rows?: number },
) {
  const { control, name, label, optional, rows } = props;
  const { t } = useTranslation();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Field
          label={label}
          optional={optional}
          error={validationText(t, fieldState.error?.message)}
        >
          {(aria) =>
            rows ? <Textarea rows={rows} {...field} {...aria} /> : <Input {...field} {...aria} />
          }
        </Field>
      )}
    />
  );
}

type MediaProps = Pick<ComponentProps<typeof MediaField>, "kind" | "onBusy" | "person">;

function BoundMedia<V extends FieldValues>(props: BoundProps<V> & MediaProps) {
  const { control, name, ...rest } = props;
  const { t } = useTranslation();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <MediaField
          {...rest}
          value={field.value}
          onChange={field.onChange}
          error={validationText(t, fieldState.error?.message)}
        />
      )}
    />
  );
}

type PickerProps = Pick<
  ComponentProps<typeof ReferencePicker>,
  "kind" | "max" | "optional" | "ordered" | "artistId"
>;

function BoundPicker<V extends FieldValues>(props: BoundProps<V> & PickerProps) {
  const { control, name, ...rest } = props;
  const { t } = useTranslation();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <ReferencePicker
          {...rest}
          value={field.value}
          onChange={field.onChange}
          error={validationText(t, fieldState.error?.message)}
        />
      )}
    />
  );
}

export function SongForm() {
  const { t } = useTranslation();
  return (
    <FormPage
      kind="songs"
      schema={songSchema}
      toValues={songValues}
      toInput={toSongInput}
      fieldNames={{ artistIds: "artists", categoryIds: "categories" }}
    >
      {({ form: { control }, onBusy }) => (
        <>
          <TextField control={control} name="name" label={t("fields.name")} />
          <BoundPicker
            control={control}
            name="artists"
            kind="artists"
            label={t("fields.artists")}
            max={limits.artists}
            ordered
          />
          <BoundMedia
            control={control}
            name="audio"
            kind="audio"
            label={t("fields.audio")}
            onBusy={onBusy}
          />
          <BoundMedia
            control={control}
            name="image"
            kind="image"
            label={t("fields.image")}
            onBusy={onBusy}
          />
          <BoundPicker
            control={control}
            name="categories"
            kind="categories"
            label={t("fields.categories")}
            max={limits.categories}
            optional
          />
          <TextField
            control={control}
            name="lyrics"
            label={t("fields.lyrics")}
            rows={10}
            optional
          />
        </>
      )}
    </FormPage>
  );
}

export function AlbumForm() {
  const { t } = useTranslation();
  return (
    <FormPage
      kind="albums"
      schema={albumSchema}
      toValues={albumValues}
      toInput={toAlbumInput}
      fieldNames={{ artistId: "artist", songIds: "songs" }}
    >
      {({ form, onBusy }) => (
        <>
          <TextField control={form.control} name="name" label={t("fields.name")} />
          <BoundPicker
            control={form.control}
            name="artist"
            kind="artists"
            label={t("fields.artist")}
            max={1}
          />
          <BoundMedia
            control={form.control}
            name="image"
            kind="image"
            label={t("fields.image")}
            onBusy={onBusy}
          />
          <TextField
            control={form.control}
            name="title"
            label={t("fields.title")}
            rows={3}
            optional
          />
          <AlbumSongs form={form} />
        </>
      )}
    </FormPage>
  );
}

/** Starts with the songs of the album's artist; a search finds those of the others too. */
function AlbumSongs({ form: { control } }: { form: UseFormReturn<AlbumValues> }) {
  const { t } = useTranslation();
  const artist = useWatch({ control, name: "artist" });
  return (
    <BoundPicker
      control={control}
      name="songs"
      kind="songs"
      label={t("fields.songs")}
      max={limits.songs}
      artistId={artist[0]?.id}
      ordered
      optional
    />
  );
}

function DescribedForm({ kind }: { kind: "artists" | "categories" }) {
  const { t } = useTranslation();
  return (
    <FormPage
      kind={kind}
      schema={describedSchema}
      toValues={describedValues}
      toInput={toDescribedInput}
    >
      {({ form: { control }, onBusy }) => (
        <>
          <TextField control={control} name="name" label={t("fields.name")} />
          <BoundMedia
            control={control}
            name="image"
            kind="image"
            label={t("fields.image")}
            onBusy={onBusy}
            person={kind === "artists"}
          />
          <TextField control={control} name="title" label={t("fields.title")} rows={3} optional />
        </>
      )}
    </FormPage>
  );
}

export const ArtistForm = () => <DescribedForm kind="artists" />;
export const CategoryForm = () => <DescribedForm kind="categories" />;
