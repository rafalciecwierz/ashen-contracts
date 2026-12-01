import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Orb } from '..';

const meta: Meta<typeof Orb> = {
  title: 'Components/Orb',
  component: Orb,
  args: { label: 'Energy', max: 100 },
  argTypes: {
    value: { control: { type: 'range', min: 0, max: 100 } },
    size: { control: 'select', options: ['lg', 'sm'] },
  },
};
export default meta;

type Story = StoryObj<typeof Orb>;

export const Full: Story = { args: { value: 100 } };

export const Half: Story = {
  args: { value: 54, valueText: '54 of 100' },
  play: async ({ canvas }) => {
    const orb = canvas.getByRole('meter', { name: 'Energy' });
    await expect(orb).toHaveAttribute('aria-valuenow', '54');
    await expect(orb).toHaveAttribute('aria-valuemax', '100');
    await expect(orb).toHaveAttribute('aria-valuetext', '54 of 100');
    await expect(canvas.getByTestId('orb-liquid').style.height).toBe('54%');
    // the surface rolls: two waves, the back one slower and the other way
    const waves = canvas.getByTestId('orb-surface').querySelectorAll('svg');
    await expect(waves).toHaveLength(2);
    // and stands still when the player prefers reduced motion
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (const wave of waves) {
      await expect(getComputedStyle(wave).animationName).toBe(
        reduced ? 'none' : 'wave',
      );
    }
  },
};

export const Low: Story = { args: { value: 8 } };

export const Empty: Story = {
  args: { value: 0 },
  play: async ({ canvas }) => {
    // no liquid, so no drifting surface left at the bottom of the socket
    await expect(canvas.queryByTestId('orb-surface')).toBeNull();
  },
};

export const OutOfRange: Story = {
  args: { value: 130 },
  play: async ({ canvas }) => {
    // a stale or optimistic value above the cap never overflows the orb
    await expect(canvas.getByRole('meter')).toHaveAttribute(
      'aria-valuenow',
      '100',
    );
    await expect(canvas.getByTestId('orb-liquid').style.height).toBe('100%');
  },
};

export const Small: Story = {
  args: { value: 54, size: 'sm' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('meter', { name: 'Energy' })).toBeVisible();
    await expect(canvas.getByText('54/100')).toBeVisible();
    // the small orb stays still: at 30 px the drift would read as flicker
    await expect(canvas.queryByTestId('orb-surface')).toBeNull();
  },
};
