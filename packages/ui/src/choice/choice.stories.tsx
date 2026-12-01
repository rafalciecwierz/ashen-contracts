import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import { Choice } from '..';
import { AcornIcon, SkullIcon, WolfIcon } from '../../.storybook/icons';

const meta: Meta<typeof Choice> = {
  title: 'Components/Choice',
  component: Choice,
  decorators: [
    (Story) => (
      <div className="max-w-md p-4">
        <Story />
      </div>
    ),
  ],
};
export default meta;

type Story = StoryObj<typeof Choice>;

export const Single: Story = {
  args: {
    name: 'origin',
    value: 'fenborn',
    title: 'Fenborn',
    description: 'Raised among the reeds. Hardy, and hard to surprise.',
    icon: <AcornIcon />,
  },
};

export const Disabled: Story = {
  args: {
    type: 'checkbox',
    name: 'traits',
    value: 'old-scars',
    title: 'Old Scars',
    description: 'Two traits already picked.',
    disabled: true,
  },
};

export const OriginGroup: Story = {
  render: () => (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-2 font-heading text-h3 text-ink">
        Where do you come from?
      </legend>
      <Choice
        name="origin"
        value="fenborn"
        title="Fenborn"
        description="Raised among the reeds. Hardy, and hard to surprise."
        icon={<AcornIcon />}
      />
      <Choice
        name="origin"
        value="hillfolk"
        title="Hillfolk"
        description="Shepherds and wolf-hunters. Keen-eyed in the dark."
        icon={<WolfIcon />}
      />
      <Choice
        name="origin"
        value="unremembered"
        title="Unremembered"
        description="You woke on the road with no name you trust."
        icon={<SkullIcon />}
      />
    </fieldset>
  ),
  play: async ({ canvas }) => {
    const group = canvas.getByRole('group', {
      name: 'Where do you come from?',
    });
    await expect(group).toBeVisible();
    const fenborn = canvas.getByRole('radio', { name: 'Fenborn' });
    // the title names the input; the flavour text is its description
    await expect(fenborn).toHaveAccessibleDescription(
      'Raised among the reeds. Hardy, and hard to surprise.',
    );
    // clicking anywhere on the card picks it
    await userEvent.click(
      canvas.getByText('Shepherds and wolf-hunters.', { exact: false }),
    );
    await expect(canvas.getByRole('radio', { name: 'Hillfolk' })).toBeChecked();
    // arrow keys move the pick within the group, as in any radio group
    await userEvent.keyboard('{ArrowDown}');
    await expect(
      canvas.getByRole('radio', { name: 'Unremembered' }),
    ).toBeChecked();
    await expect(
      canvas.getByRole('radio', { name: 'Hillfolk' }),
    ).not.toBeChecked();
  },
};

export const TraitGroup: Story = {
  render: () => (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-2 font-heading text-h3 text-ink">
        Pick two traits
      </legend>
      <Choice
        type="checkbox"
        name="traits"
        value="light-sleeper"
        title="Light Sleeper"
        description="Hard to catch unawares at camp."
        defaultChecked
      />
      <Choice
        type="checkbox"
        name="traits"
        value="old-scars"
        title="Old Scars"
        description="You have been hurt before, and it shows."
      />
      <Choice
        type="checkbox"
        name="traits"
        value="silver-tongue"
        title="Silver Tongue"
        description="Merchants like you more than they should."
      />
    </fieldset>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByText('Old Scars'));
    await expect(
      canvas.getByRole('checkbox', { name: 'Light Sleeper' }),
    ).toBeChecked();
    await expect(
      canvas.getByRole('checkbox', { name: 'Old Scars' }),
    ).toBeChecked();
    // Space toggles the focused one off again
    await userEvent.keyboard(' ');
    await expect(
      canvas.getByRole('checkbox', { name: 'Old Scars' }),
    ).not.toBeChecked();
  },
};
