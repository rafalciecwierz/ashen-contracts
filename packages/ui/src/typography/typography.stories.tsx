import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Typography } from '..';

const meta: Meta<typeof Typography> = {
  title: 'Components/Typography',
  component: Typography,
  args: { children: 'Wolves on the mill road, three nights running.' },
  argTypes: {
    variant: {
      control: 'select',
      options: ['h1', 'h2', 'h3', 'body', 'small', 'caption'],
    },
    tone: { control: 'select', options: ['ink', 'muted', 'error'] },
  },
  decorators: [
    (Story) => (
      <div className="max-w-2xl p-4">
        <Story />
      </div>
    ),
  ],
};
export default meta;

type Story = StoryObj<typeof Typography>;

export const Body: Story = {};

export const Scale: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <Typography variant="h1">The Old Forest</Typography>
      <Typography variant="h2">Enter the Clearing</Typography>
      <Typography variant="h3">Wolves on the mill road</Typography>
      <Typography>
        The innkeeper slides a folded notice across the counter. Something moves
        between the pines, and the trail is fresh.
      </Typography>
      <Typography variant="small" tone="muted">
        Costs 10 energy.
      </Typography>
      <Typography variant="caption">Pines older than the kingdom.</Typography>
      <Typography variant="small" tone="error">
        Not enough energy.
      </Typography>
    </div>
  ),
  play: async ({ canvas }) => {
    // each variant renders its own element by default
    await expect(
      canvas.getByRole('heading', { level: 1, name: 'The Old Forest' }),
    ).toBeVisible();
    await expect(
      canvas.getByRole('heading', { level: 2, name: 'Enter the Clearing' }),
    ).toBeVisible();
    await expect(
      canvas.getByRole('heading', {
        level: 3,
        name: 'Wolves on the mill road',
      }),
    ).toBeVisible();
    await expect(canvas.getByText('Costs 10 energy.').tagName).toBe('P');
    await expect(canvas.getByText('Not enough energy.')).toHaveClass(
      'text-error',
    );
  },
};

export const LevelApartFromLook: Story = {
  args: { variant: 'h2', as: 'h1', children: 'Enter the Clearing' },
  play: async ({ canvas }) => {
    // the outline says h1, the design says the h2 size
    const heading = canvas.getByRole('heading', { level: 1 });
    await expect(heading).toHaveClass('text-h2');
    await expect(getComputedStyle(heading).fontSize).toBe('30px');
  },
};

export const ClassNameOverride: Story = {
  args: {
    variant: 'caption',
    className: 'text-ink not-italic',
    children: 'Pines older than the kingdom.',
  },
  play: async ({ canvas }) => {
    // the caller's colour replaces the variant's muted tone, the size stays
    const text = canvas.getByText('Pines older than the kingdom.');
    await expect(text).toHaveClass('text-ink', 'text-small', 'not-italic');
    await expect(text).not.toHaveClass('text-ink-muted');
  },
};
