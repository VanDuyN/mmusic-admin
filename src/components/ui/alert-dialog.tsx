import { AlertDialog as Primitive } from "radix-ui";
import type { ReactNode } from "react";
import { Button } from "./button";

interface AlertDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  text: string;
  cancel: string;
  /** What does it, as buttons. */
  children: ReactNode;
}

/** Asks before something that cannot be undone or that hits a person. */
export function AlertDialog({ open, onClose, title, text, cancel, children }: AlertDialogProps) {
  return (
    <Primitive.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Primitive.Portal>
        <Primitive.Overlay className="fixed inset-0 z-40 animate-in-fade bg-black/70" />
        <Primitive.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 animate-in-fade overflow-y-auto rounded-lg border bg-surface p-6">
          <Primitive.Title className="text-lg font-semibold break-words">{title}</Primitive.Title>
          <Primitive.Description className="mt-2 leading-relaxed text-muted">
            {text}
          </Primitive.Description>
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <Primitive.Cancel asChild>
              <Button variant="outline">{cancel}</Button>
            </Primitive.Cancel>
            {children}
          </div>
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
}
