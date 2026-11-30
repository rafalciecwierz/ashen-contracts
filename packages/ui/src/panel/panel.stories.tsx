import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Button, Panel } from '..';

const meta: Meta<typeof Panel> = {
  title: 'Components/Panel',
  component: Panel,
  argTypes: {
    as: { control: 'select', options: ['div', 'section', 'article', 'aside'] },
  },
  decorators: [
    (Story) => (
      <div className="max-w-lg p-4">
        <Story />
      </div>
    ),
  ],
};
export default meta;

type Story = StoryObj<typeof Panel>;

export const Plain: Story = {
  args: {
    children: (
      <p>
        The innkeeper slides a folded notice across the counter. Wolves on the
        mill road, three nights running.
      </p>
    ),
  },
};

export const Ornate: Story = {
  args: {
    ornate: true,
    as: 'section',
    'aria-labelledby': 'panel-title',
    children: (
      <>
        <h2 id="panel-title" className="mb-2 font-heading text-h3">
          The forest
        </h2>
        <p className="mb-4 text-ink-muted">
          Something moves between the pines, and the trail is fresh.
        </p>
        <Button>Go again</Button>
      </>
    ),
  },
  play: async ({ canvas, canvasElement }) => {
    // a titled section is a landmark the player can jump to
    await expect(
      canvas.getByRole('region', { name: 'The forest' }),
    ).toBeVisible();
    // the corner ornaments are hidden from assistive technology
    const spikes = canvasElement.querySelectorAll('svg[aria-hidden="true"]');
    await expect(spikes).toHaveLength(4);
  },
};
