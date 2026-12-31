import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DeFire — Personal FIRE Planning & Post-Retirement Command Center",
  description:
    "Local-first US early-40s FIRE planning, multi-state tax modeling, ACA healthcare bridge, mortgage payoff analysis, and MCP AI querying.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
