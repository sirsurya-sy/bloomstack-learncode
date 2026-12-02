import type { Metadata } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";

import { ThemeProvider } from "@/components/m3/ThemeProvider";
import { BLOOM_SOURCE_COLOR, formatM3ThemeCss } from "@/lib/m3/tokens";

import "./globals.css";

const robotoFlex = localFont({
  src: "../node_modules/@fontsource-variable/roboto-flex/files/roboto-flex-latin-wght-normal.woff2",
  variable: "--font-roboto-flex",
  weight: "100 1000",
  style: "normal",
  display: "swap",
});

const robotoMono = localFont({
  src: [
    {
      path: "../node_modules/@fontsource/roboto-mono/files/roboto-mono-latin-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../node_modules/@fontsource/roboto-mono/files/roboto-mono-latin-500-normal.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../node_modules/@fontsource/roboto-mono/files/roboto-mono-latin-700-normal.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-roboto-mono",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: "BloomStack",
  description:
    "Bilingual HTML, CSS, and JavaScript learning platform built with Material You.",
  icons: {
    icon: "/assets/bloomstack-logo.svg",
  },
};

const themeInitScript = `
(function(){
  try {
    var m = localStorage.getItem('bloomstack-theme');
    if (m === 'light' || m === 'dark') {
      document.documentElement.dataset.theme = m;
    }
    var c = localStorage.getItem('bloomstack-source-color');
    var css = localStorage.getItem('bloomstack-theme-css');
    if (c && css && /^#[0-9a-f]{6}$/i.test(c)) {
      var custom = document.getElementById('m3-theme-custom');
      if (!custom) {
        custom = document.createElement('style');
        custom.id = 'm3-theme-custom';
        document.head.appendChild(custom);
      }
      custom.textContent = css;
      document.documentElement.dataset.sourceColor = c.toUpperCase();
    } else {
      document.documentElement.dataset.sourceColor = '#356A45';
    }
  } catch (_) {}
})();
`;

export default function RootLayout({ children }: { children: ReactNode }) {
  const tokenStyles = formatM3ThemeCss(BLOOM_SOURCE_COLOR);

  return (
    <html
      lang="en"
      className={`${robotoFlex.variable} ${robotoMono.variable}`}
      suppressHydrationWarning
    >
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
