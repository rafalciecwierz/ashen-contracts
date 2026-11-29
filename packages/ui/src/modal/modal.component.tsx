'use client';
import type { ReactNode } from 'react';
import { Dialog } from 'radix-ui';

export interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  /** Accessible name of the ✕ button; pass a translated string. Defaults to `'Close'`. */
  closeLabel?: string;
}

export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  closeLabel = 'Close',
}: ModalProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-bg/80" />
        <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md max-h-[85vh] overflow-y-auto rounded-sm bg-surface border border-surface-raised p-6 shadow-panel font-body text-ink">
          <Dialog.Title className="text-h3 font-heading text-ink mb-1">
            {title}
          </Dialog.Title>
          {description && (
            <Dialog.Description className="text-small text-ink-muted mb-4">
              {description}
            </Dialog.Description>
          )}
          {children}
          <Dialog.Close asChild>
            <button
              aria-label={closeLabel}
              className="absolute top-3 right-3 text-ink-muted hover:text-ink transition-colors"
            >
              ✕
            </button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
