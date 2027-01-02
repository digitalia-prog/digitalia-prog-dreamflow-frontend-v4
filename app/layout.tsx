import "./globals.css";
import { cookies } from "next/headers";
import AppHeader from "@/components/AppHeader";
import { ThemePreference } from "@/components/ThemeToggle";
import type { ReactNode } from "react";

export const metadata = {
  title: "UGC Growth",
  description: "UGC Growth — Creative Intelligence",
};

type Locale = "fr" | "en" | "ar" | "zh";

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const cookieStore = await cookies();

  const locale =
    (cookieStore.get("NEXT_LOCALE")?.value as Locale) ?? "fr";

  return (
    <html lang={locale} data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `try{document.documentElement.dataset.theme=localStorage.getItem("ugc_growth_theme")==="dark"?"dark":"light"}catch{}` }} />
      </head>
      <body>
        <ThemePreference />
        <AppHeader />
        {children}
      </body>
    </html>
  );
}
