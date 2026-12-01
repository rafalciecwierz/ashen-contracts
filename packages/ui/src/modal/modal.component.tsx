'use client';
import type { ReactNode } from 'react';
import { Dialog } from 'radix-ui';
import { Spikes } from '../ornaments/spikes.component';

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
        <Dialog.Content className="fixed top-1/2 left-1/2 max-h-[85vh] w-[calc(100%-3rem)] max-w-md -translate-x-1/2 -translate-y-1/2 border border-frame bg-linear-to-b from-surface-raised to-surface p-6 font-body text-ink shadow-frame">
          <Spikes />
          {/* the body scrolls, not the frame, so the corner spikes stay put */}
          <div className="max-h-[calc(85vh-3rem)] overflow-y-auto">
            <Dialog.Title className="mb-1 pr-8 font-heading text-h3 text-ink">
              {title}
            </Dialog.Title>
            {description && (
              <Dialog.Description className="mb-4 text-small text-ink-muted">
                {description}
              </Dialog.Description>
            )}
            {children}
          </div>
          <Dialog.Close asChild>
            <button
              aria-label={closeLabel}
              className="absolute top-2 right-2 grid size-11 cursor-pointer place-items-center text-ink-muted transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-focus motion-reduce:transition-none"
            >
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-6">
                <path
                  d="M3 3l10 10M13 3L3 13"
                  stroke="currentColor"
                  strokeWidth="2"
                />
              </svg>
            </button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
