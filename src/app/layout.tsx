import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { registerSW } from "./sw-registration";
import { QueryProvider } from "@/components/query-provider";
import { InstallPrompt } from "@/components/install-prompt";
import { SyncProvider } from "@/components/sync-provider";
import { ToastProvider } from "@/components/toast-provider";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Ankaraa - Sell Fabrics. Not Updates.",
  description: "Turn today's arrivals into a live catalogue in minutes.",
  manifest: "/manifest.json",
  themeColor: "#3b82f6",
  viewport: "width=device-width, initial-scale=1, maximum-scale=1",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Ankaraa",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  registerSW();

  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" href="/icon-192.png" />
      </head>
      <body className={inter.className}>
        <QueryProvider>
          <SyncProvider>
            <ToastProvider>
              {children}
            </ToastProvider>
          </SyncProvider>
          <InstallPrompt />
        </QueryProvider>
      </body>
    </html>
  );
}
