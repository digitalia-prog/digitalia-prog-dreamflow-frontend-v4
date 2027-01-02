import "./globals.css";
import { cookies } from "next/headers";
import AppHeader from "@/components/AppHeader";
import ConsentProvider from "@/components/ConsentProvider";
import LegalFooter from "@/components/LegalFooter";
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
    <html lang={locale}>
      <body>
        <ConsentProvider>
          <AppHeader />
          {children}
          <LegalFooter />
        </ConsentProvider>
      </body>
    </html>
  );
}
