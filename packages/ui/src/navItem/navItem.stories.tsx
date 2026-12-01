import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import { NavItem } from '..';
import {
  CharacterIcon,
  JournalIcon,
  LockIcon,
  MapIcon,
} from '../../.storybook/icons';

const meta: Meta<typeof NavItem> = {
  title: 'Components/NavItem',
  component: NavItem,
  decorators: [
    (Story) => (
      <div className="w-64 p-4">
        <Story />
      </div>
    ),
  ],
};
export default meta;

type Story = StoryObj<typeof NavItem>;

export const Default: Story = {
  args: { href: '#character', icon: <CharacterIcon />, children: 'Character' },
};

export const Current: Story = {
  args: {
    href: '#map',
    icon: <MapIcon />,
    current: true,
    children: 'Map',
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Map' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  },
};

export const Locked: Story = {
  args: {
    href: '#stronghold',
    icon: <LockIcon />,
    locked: true,
    hint: 'unlocks later',
    children: 'Stronghold',
  },
  play: async ({ canvas }) => {
    // a locked place is text, not a link, so it cannot be followed or tabbed to
    await expect(canvas.queryByRole('link')).toBeNull();
    await expect(canvas.getByText('Stronghold')).toBeVisible();
    await expect(canvas.getByText('unlocks later')).toBeVisible();
  },
};

export const AsLink: Story = {
  args: {
    icon: <JournalIcon />,
    asChild: true,
    children: <a href="#journal">Journal</a>,
  },
  play: async ({ canvas }) => {
    // the child element becomes the plaque, with the socket inside it
    const link = canvas.getByRole('link', { name: 'Journal' });
    await expect(link).toHaveAttribute('href', '#journal');
    await expect(link.querySelector('svg')).not.toBeNull();
  },
};

export const InNavigation: Story = {
  render: () => (
    <nav aria-label="Game">
      <ul className="flex flex-col gap-2.5">
        <li>
          <NavItem href="#map" icon={<MapIcon />} current>
            Map
          </NavItem>
        </li>
        <li>
          <NavItem href="#character" icon={<CharacterIcon />}>
            Character
          </NavItem>
        </li>
        <li>
          <NavItem href="#journal" icon={<JournalIcon />}>
            Journal
          </NavItem>
        </li>
        <li>
          <NavItem icon={<LockIcon />} locked hint="unlocks later">
            Stronghold
          </NavItem>
        </li>
      </ul>
    </nav>
  ),
  play: async ({ canvas }) => {
    const nav = canvas.getByRole('navigation', { name: 'Game' });
    await expect(nav).toBeVisible();
    // Tab moves through the three links and skips the locked item
    await userEvent.tab();
    await expect(canvas.getByRole('link', { name: 'Map' })).toHaveFocus();
    await userEvent.tab();
    await userEvent.tab();
    await expect(canvas.getByRole('link', { name: 'Journal' })).toHaveFocus();
    await expect(canvas.getAllByRole('link')).toHaveLength(3);
  },
};
