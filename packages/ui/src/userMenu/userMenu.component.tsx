'use client';

import { DropdownMenu } from 'radix-ui';
import { Avatar } from '../avatar/avatar.component';

export interface UserMenuItem {
  /** Stable identifier, used as the React key (labels change with the locale). */
  id: string;
  label: string;
  onSelect: () => void;
  /** Shown but not selectable, e.g. while the item's action is pending. */
  disabled?: boolean;
}

export interface UserMenuProps {
  /** Shown as the avatar's label and as the heading of the menu. */
  name: string;
  /** Secondary line under the name, e.g. the account email. */
  description?: string;
  /** Avatar image URL; the initial of `name` is shown when absent. */
  avatarSrc?: string;
  items: UserMenuItem[];
}

export function UserMenu({
  name,
  description,
  avatarSrc,
  items,
}: UserMenuProps) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          className="grid size-11 cursor-pointer place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <Avatar name={name} src={avatarSrc} />
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 min-w-56 border border-frame bg-surface p-1 font-body text-ink shadow-panel"
        >
          <DropdownMenu.Label className="px-3 py-2">
            <div className="font-heading text-body text-ink">{name}</div>
            {description && (
              <div className="text-small text-ink-muted">{description}</div>
            )}
          </DropdownMenu.Label>

          <DropdownMenu.Separator className="my-1 h-px bg-frame-lo" />

          {items.map((item) => (
            <DropdownMenu.Item
              key={item.id}
              onSelect={item.onSelect}
              disabled={item.disabled}
              className="cursor-pointer px-3 py-2 text-body outline-none data-highlighted:bg-surface-raised data-highlighted:shadow-[inset_2px_0_0_var(--color-focus)] data-disabled:cursor-not-allowed data-disabled:text-ink-muted"
            >
              {item.label}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
