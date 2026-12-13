import type { Metadata } from "next";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { routing } from "@/i18n/routing";

import ThemeProvider from "@/components/ui/ThemeProvider";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import "../globals.css";
import FavoritesProvider from "@/components/favorites/FavoritesProvider";
export const metadata: Metadata = {
  title: "Qonys — Real Estate Kazakhstan",
  description: "Find your new home with Qonys.",
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({
    locale,
  }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);

  return (
    <html lang={locale} suppressHydrationWarning>
      <body>
        <NextIntlClientProvider>
  <ThemeProvider>
    <FavoritesProvider>

      <Header />

      {children}

      <Footer />

    </FavoritesProvider>
  </ThemeProvider>
</NextIntlClientProvider>
      </body>
    </html>
  );
}