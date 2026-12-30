import { Music, User } from "lucide-react";
import { useState } from "react";
import { mediaUrl } from "@/lib/env";
import { cn } from "@/lib/utils";

interface CoverProps {
  path: string;
  /** People are round, as in the app. */
  person?: boolean;
  className?: string;
}

/** Decoration: the name is always next to it. */
export function Cover({ path, person, className }: CoverProps) {
  const [broken, setBroken] = useState<string>();
  const shape = cn("size-9 shrink-0", person ? "rounded-full" : "rounded", className);
  if (!path || broken === path) {
    const Icon = person ? User : Music;
    return (
      <span className={cn("grid place-items-center bg-surface-strong text-muted", shape)}>
        <Icon aria-hidden className="size-4" />
      </span>
    );
  }
  return (
    <img
      src={mediaUrl(path)}
      alt=""
      loading="lazy"
      onError={() => setBroken(path)}
      className={cn("bg-surface-strong object-cover", shape)}
    />
  );
}
