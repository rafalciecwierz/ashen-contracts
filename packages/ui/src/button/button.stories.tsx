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

export const Disabled: Story = {
  args: { variant: 'primary', children: 'Go again', disabled: true },
};

export const AsLink: Story = {
  args: {
    variant: 'primary',
    asChild: true,
    children: <a href="#register">Start your adventure</a>,
  },
  play: async ({ canvas }) => {
    // asChild keeps link semantics: a navigation is announced and behaves as a link
    const link = canvas.getByRole('link', { name: 'Start your adventure' });
    await expect(link).toHaveAttribute('href', '#register');
    await expect(link).not.toHaveAttribute('type');
    await expect(canvas.queryByRole('button')).toBeNull();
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
    // a destructive button: the fill lives on ::after and the border on ::before
    className:
      'text-ink text-small px-10 before:bg-danger after:from-danger-lo after:to-danger-lo',
    children: 'Abandon contract',
  },
  play: async ({ canvas }) => {
    const button = canvas.getByRole('button', { name: 'Abandon contract' });
    // the caller's classes replace the variant's, pseudo-element variants included
    await expect(button).toHaveClass(
      'after:from-danger-lo',
      'before:bg-danger',
    );
    await expect(button).not.toHaveClass('after:from-primary-hi');
    await expect(button).not.toHaveClass('before:bg-primary-hi');
    await expect(button).toHaveClass('px-10', 'min-h-12');
    await expect(button).not.toHaveClass('px-8');
    // the project's text sizes are configured in cn(), so a size and a colour both survive
    await expect(button).toHaveClass('text-ink', 'text-small');
    await expect(button).not.toHaveClass('text-on-primary');
  },
};
