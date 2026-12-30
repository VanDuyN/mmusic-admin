import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const field =
  "border-input bg-surface placeholder:text-muted w-full rounded-md border px-3 transition-colors duration-150 hover:border-muted disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-danger";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(field, "h-9", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(field, "min-h-20 py-2", className)} {...props} />;
}

/** The browser's own list: it works on phones and with every keyboard. */
export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn(field, "h-9 w-auto pr-2", className)} {...props} />;
}
