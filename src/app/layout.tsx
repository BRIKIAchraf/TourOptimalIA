import "@fontsource-variable/inter/wght.css";
import "./style.css";
import "./modules.css";
import "./intelligence.css";
import "./incidents.css";
import "./guided.css";
import { Providers } from "@/components/context";
import Shell from "@/components/shell";
import type { Metadata } from "next";
export const metadata: Metadata = {
  title: {
    default: "Executive Overview · TourOptima AI",
    template: "%s · TourOptima AI",
  },
  description:
    "Hotel decision intelligence for operating teams and executives.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Providers>
          <Shell>{children}</Shell>
        </Providers>
      </body>
    </html>
  );
}
