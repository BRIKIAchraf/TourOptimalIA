import type { Meta, StoryObj } from "@storybook/react-vite";
import { Badge } from "./ui";
const meta = {
  title: "Decision intelligence/Status",
  component: Badge,
  args: { children: "Verified", tone: "good" },
  argTypes: {
    tone: { control: "select", options: ["good", "warn", "red", "neutral"] },
  },
} satisfies Meta<typeof Badge>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Verified: Story = {};
export const Estimated: Story = {
  args: { children: "Estimated", tone: "warn" },
};
export const Pending: Story = {
  args: { children: "Pending", tone: "neutral" },
};
