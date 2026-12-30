import { useQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, X } from "lucide-react";
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { listQuery } from "@/api/queries";
import type { Kind, Reference } from "@/api/types";
import { cn } from "@/lib/utils";
import { Field } from "./field";
import { SEARCH_DELAY_MS } from "./list-controls";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

interface ReferencePickerProps {
  kind: Kind;
  label: string;
  value: Reference[];
  onChange: (value: Reference[]) => void;
  max: number;
  optional?: boolean;
  /** Whether the order of what is chosen means something. */
  ordered?: boolean;
  /** Offers the songs of this artist until something is searched for. */
  artistId?: string;
  error: string | undefined;
}

/** Searches items of the catalogue by name and collects the ones chosen. */
export function ReferencePicker(props: ReferencePickerProps) {
  const { kind, label, value, onChange, max, optional, ordered, artistId, error } = props;
  const { t } = useTranslation();
  const listId = useId();
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [active, setActive] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const { data, isError } = useQuery({
    ...listQuery(kind, {
      q: query || undefined,
      artistId: query ? undefined : artistId,
      sort: "name",
      limit: 20,
    }),
    enabled: isOpen,
  });
  const chosen = new Set(value.map(({ id }) => id));
  const options = (data?.data ?? []).filter(({ id }) => !chosen.has(id));
  const isFull = value.length >= max;
  const current = options[Math.min(active, options.length - 1)];
  const optionId = (id: string) => `${listId}-${id}`;

  function search(next: string) {
    setText(next);
    setIsOpen(true);
    setActive(0);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setQuery(next.trim()), SEARCH_DELAY_MS);
  }

  function add({ id, name, hidden }: Reference) {
    onChange([...value, { id, name, hidden }]);
    clearTimeout(timer.current);
    setText("");
    setQuery("");
    setActive(0);
    setIsOpen(value.length + 1 < max);
  }

  function move(from: number, to: number) {
    const next = [...value];
    const [item] = next.splice(from, 1);
    if (item) next.splice(to, 0, item);
    onChange(next);
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!isOpen) return setIsOpen(true);
      const step = event.key === "ArrowDown" ? 1 : -1;
      const count = Math.max(1, options.length);
      setActive((Math.min(active, count - 1) + step + count) % count);
    } else if (event.key === "Enter") {
      // Never sends the form from here.
      event.preventDefault();
      if (isOpen && current) add(current);
    } else if (event.key === "Escape") {
      setIsOpen(false);
    }
  }

  return (
    <Field
      label={label}
      optional={optional}
      hint={isFull && max > 1 ? t("picker.full", { max }) : undefined}
      error={error}
    >
      {(control) => (
        <div className="space-y-2">
          {/* With room for one, it has to be removed before another is chosen. */}
          <div className={cn("relative", isFull && "hidden")}>
            <Input
              {...control}
              role="combobox"
              aria-expanded={isOpen}
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={isOpen && current ? optionId(current.id) : undefined}
              autoComplete="off"
              placeholder={t("picker.search")}
              value={text}
              onChange={(event) => search(event.target.value)}
              onFocus={() => setIsOpen(true)}
              onClick={() => setIsOpen(true)}
              onBlur={() => setIsOpen(false)}
              onKeyDown={onKeyDown}
            />
            {isOpen && (
              <div className="absolute inset-x-0 top-full z-20 mt-1 max-h-64 overflow-y-auto rounded-md border bg-surface-strong p-1 shadow-lg shadow-black">
                <ul id={listId} role="listbox" aria-label={label}>
                  {options.map((option, index) => (
                    <li
                      key={option.id}
                      id={optionId(option.id)}
                      role="option"
                      aria-selected={option === current}
                      ref={(element) => {
                        if (option === current) element?.scrollIntoView?.({ block: "nearest" });
                      }}
                      // Before the input loses focus, which would close the list.
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => add(option)}
                      onMouseMove={() => setActive(index)}
                      className={cn(
                        "cursor-pointer rounded px-2 py-2 break-words",
                        option === current && "bg-primary text-primary-foreground",
                      )}
                    >
                      {option.name}
                      {"artists" in option && Array.isArray(option.artists) && (
                        <span className={cn("ml-2", option !== current && "text-muted")}>
                          {option.artists.map(({ name }) => name).join(", ")}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
                {options.length === 0 && (
                  <p role="status" className="px-2 py-2 text-muted">
                    {isError
                      ? t("picker.failed")
                      : data
                        ? t("picker.nothing")
                        : t("common.loading")}
                  </p>
                )}
              </div>
            )}
          </div>
          {value.length > 0 && (
            <ul aria-label={label} className="divide-y rounded-md border">
              {value.map((item, index) => (
                <li key={item.id} className="flex items-center gap-1 py-0.5 pr-1 pl-3">
                  {ordered && (
                    <span className="w-7 shrink-0 text-muted tabular-nums">{index + 1}</span>
                  )}
                  <span className="min-w-0 flex-1 break-words">
                    {item.name}
                    {item.hidden && <span className="ml-2 text-warning">{t("common.hidden")}</span>}
                  </span>
                  {ordered && (
                    <>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={t("picker.up", { name: item.name })}
                        disabled={index === 0}
                        onClick={() => move(index, index - 1)}
                      >
                        <ArrowUp aria-hidden />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={t("picker.down", { name: item.name })}
                        disabled={index === value.length - 1}
                        onClick={() => move(index, index + 1)}
                      >
                        <ArrowDown aria-hidden />
                      </Button>
                    </>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t("picker.remove", { name: item.name })}
                    onClick={() => onChange(value.filter(({ id }) => id !== item.id))}
                  >
                    <X aria-hidden />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Field>
  );
}
