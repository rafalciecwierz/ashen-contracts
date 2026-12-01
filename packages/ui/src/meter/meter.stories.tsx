import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Meter } from '..';

const meta: Meta<typeof Meter> = {
  title: 'Components/Meter',
  component: Meter,
  args: { label: 'Experience', max: 1000 },
  decorators: [
    (Story) => (
      <div className="max-w-xs p-4">
        <Story />
      </div>
    ),
  ],
};
export default meta;

type Story = StoryObj<typeof Meter>;

export const Experience: Story = {
  args: { value: 340, valueText: '340 of 1000' },
  play: async ({ canvas }) => {
    // the visible label names the bar
    const meter = canvas.getByRole('meter', { name: 'Experience' });
    await expect(meter).toHaveAttribute('aria-valuenow', '340');
    await expect(meter).toHaveAttribute('aria-valuetext', '340 of 1000');
    await expect(canvas.getByTestId('meter-fill').style.width).toBe('34%');
  },
};

export const Empty: Story = {
  args: { value: 0 },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId('meter-fill').style.width).toBe('0%');
  },
};

export const Full: Story = { args: { value: 1000 } };
