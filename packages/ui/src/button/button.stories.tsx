import type { Meta, StoryObj } from '@storybook/react-vite';
import type { SubmitEvent } from 'react';
import { expect, fn, userEvent } from 'storybook/test';
import { Button } from '..';

const meta: Meta<typeof Button> = {
  title: 'Components/Button',
  component: Button,
  argTypes: {
    variant: {
      control: 'select',
      options: ['primary', 'secondary'],
    },
  },
};
export default meta;

type Story = StoryObj<typeof Button>;

export const Primary: Story = {
  args: {
    variant: 'primary',
    children: 'Enter the Clearing',
  },
};

export const Secondary: Story = {
  args: {
    variant: 'secondary',
    children: 'Cancel',
  },
};

const onSubmit = fn((event: SubmitEvent) => event.preventDefault());

export const InsideForm: Story = {
  render: (args) => (
    <form onSubmit={onSubmit}>
      <Button {...args}>Cancel</Button>
    </form>
  ),
  args: { variant: 'secondary' },
  play: async ({ canvas }) => {
    onSubmit.mockClear();
    const button = canvas.getByRole('button', { name: 'Cancel' });
    await expect(button).toHaveAttribute('type', 'button');
    await userEvent.click(button);
    await expect(onSubmit).not.toHaveBeenCalled();
  },
};

export const ClassNameOverride: Story = {
  args: {
    variant: 'primary',
    className: 'bg-danger-lo hover:bg-danger-lo text-ink text-small px-8',
    children: 'Abandon contract',
  },
  play: async ({ canvas }) => {
    const button = canvas.getByRole('button', { name: 'Abandon contract' });
    await expect(button).toHaveClass('bg-danger-lo', 'px-8', 'py-2');
    await expect(button).not.toHaveClass('bg-primary');
    // the project's text sizes are configured in cn(), so a size and a colour both survive
    await expect(button).toHaveClass('text-ink', 'text-small');
    await expect(button).not.toHaveClass('text-on-primary');
    await expect(button).not.toHaveClass('px-5');
    // the hover colour is overridden too: bone text on the default gold hover fails contrast,
    // and CI's axe check sees the hover state when the real pointer rests on the button
    await expect(button).not.toHaveClass('hover:bg-primary-hi');
  },
};
