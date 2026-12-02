import type { Metadata } from "next";
import type { ReactNode } from "react";

import { ThemeProvider } from "@/components/m3/ThemeProvider";
import { BLOOM_SOURCE_COLOR, formatM3ThemeCss } from "@/lib/m3/tokens";

import "./globals.css";

export const metadata: Metadata = {
  title: "BloomStack",
  description:
    "Bilingual HTML, CSS, and JavaScript learning platform built with Material You.",
  icons: {
    icon: "/assets/material/bloomstack-mark.svg",
  },
};

const themeInitScript = `
(function(){
  try {
    var m = localStorage.getItem('bloomstack-theme');
    if (m === 'light' || m === 'dark') {
      document.documentElement.dataset.theme = m;
    }
  } catch (_) {}
})();
`;

export default function RootLayout({ children }: { children: ReactNode }) {
  const tokenStyles = formatM3ThemeCss(BLOOM_SOURCE_COLOR);

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <style id="m3-theme-tokens">{tokenStyles}</style>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
