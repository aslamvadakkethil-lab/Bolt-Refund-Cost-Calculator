import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Bolt Driver BER: Refund & Cost Calculator",
  description:
    "Refund and cost calculator for Daily rental, Package, and Pay-as-you-go car sharing trips.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <body
        className="min-h-full bg-background text-foreground flex flex-col selection:bg-emerald-500/20"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
