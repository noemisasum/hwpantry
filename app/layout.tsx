import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HW Pantry",
  description: "HKTVMall-only pantry orders",
};

const THEME_INIT_SCRIPT = `
(function() {
  try {
    var k = "hwpantry.theme";
    var v = localStorage.getItem(k) || "system";
    var prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    var theme = (v === "system") ? (prefersDark ? "dark" : "light") : v;
    document.documentElement.dataset.theme = theme;
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
