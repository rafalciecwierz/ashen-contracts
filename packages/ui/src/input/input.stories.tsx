import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import { Input } from '..';

const meta: Meta<typeof Input> = {
  title: 'Components/Input',
  component: Input,
};
export default meta;

type Story = StoryObj<typeof Input>;

export const Default: Story = {
  args: {
    label: 'Email',
    type: 'email',
    placeholder: 'you@example.com',
  },
};

export const WithError: Story = {
  args: {
    label: 'Email',
    type: 'email',
    defaultValue: 'not-an-email',
    error: 'Enter a valid email address.',
  },
  play: async ({ canvas }) => {
    const input = canvas.getByLabelText('Email');
    await expect(input).toHaveAccessibleDescription(
      'Enter a valid email address.',
    );
    // focusing the field to fix it must not replace the red border with the focus colour
    await userEvent.click(input);
    await expect(input).toHaveFocus();
    // read the colour after the border transition has run, not its first frame
    await Promise.all(input.getAnimations().map((a) => a.finished));
    await expect(getComputedStyle(input).borderColor).toBe('rgb(201, 42, 34)');
  },
};

export const Password: Story = {
  args: {
    label: 'Password',
    type: 'password',
    placeholder: '••••••••',
  },
};
