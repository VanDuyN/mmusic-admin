import { Search, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ListParams } from "@/lib/list-params";
import { Button } from "./ui/button";
import { Input, Select } from "./ui/input";

export const SEARCH_DELAY_MS = 300;
const MAX_QUERY = 200;

/** Searches when typing pauses. */
export function SearchBox({ list }: { list: ListParams }) {
  const { t } = useTranslation();
  const query = list.text("q");
  const [text, setText] = useState(query);
  const [shown, setShown] = useState(query);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  // The address changed by itself: the back button, or a cleared filter.
  if (query !== shown) {
    setShown(query);
    if (query !== text.trim()) setText(query);
  }

  function search(value: string, delay: number) {
    setText(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (value.trim() !== query) list.set("q", value.trim(), { replace: true });
    }, delay);
  }

  return (
    <div className="relative w-full sm:w-72">
      <Search
        aria-hidden
        className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted"
      />
      <Input
        type="search"
        aria-label={t("list.search")}
        placeholder={t("list.search")}
        maxLength={MAX_QUERY}
        className="pl-9"
        value={text}
        onChange={(event) => search(event.target.value, SEARCH_DELAY_MS)}
        onKeyDown={(event) => {
          if (event.key === "Enter") search(text, 0);
        }}
      />
    </div>
  );
}

interface ChoiceProps<T extends string> {
  list: ListParams;
  name: string;
  label: string;
  /** Value and text; the first is the default. */
  options: readonly [readonly [T, string], ...(readonly [T, string])[]];
}

export function Choice<T extends string>({ list, name, label, options }: ChoiceProps<T>) {
  const id = useId();
  const [first] = options;
  const value = options.find(([option]) => option === list.text(name)) ?? first;
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="text-muted">
        {label}
      </label>
      <Select
        id={id}
        value={value[0]}
        onChange={({ target }) => list.set(name, target.value === first[0] ? "" : target.value)}
      >
        {options.map(([option, text]) => (
          <option key={option} value={option}>
            {text}
          </option>
        ))}
      </Select>
    </div>
  );
}

/** A filter that a link from another page set. */
export function FilterChip({ text, onRemove }: { text: string; onRemove: () => void }) {
  const { t } = useTranslation();
  return (
    <Button
      variant="outline"
      aria-label={t("common.removeFilter", { name: text })}
      onClick={onRemove}
      className="max-w-full border-primary px-3"
    >
      <span className="truncate">{text}</span>
      <X aria-hidden />
    </Button>
  );
}
