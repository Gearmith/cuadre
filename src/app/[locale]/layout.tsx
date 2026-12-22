import type { Metadata, Viewport } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ThemeProvider } from "next-themes";
import { Inter } from "next/font/google";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { Splash } from "@/components/splash";
import { LAUNCH_BACKGROUND, LAUNCH_BOOT_SCRIPT, LAUNCH_SCREENS } from "@/lib/launch-screens";
import "../globals.css";
import "../launch-mark.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    title: { default: t("appName"), template: `%s · ${t("appName")}` },
    description: t("description"),
    applicationName: t("appName"),
    appleWebApp: {
      capable: true,
      title: t("appName"),
      // No "black-translucent": iOS 26 difumina la parte de arriba de la página. Ver `ClockStrip`.
      statusBarStyle: "default",
      startupImage: LAUNCH_SCREENS.map(({ name, media }) => ({ url: `/splash/${name}`, media })),
    },
    // Next sólo escribe el nombre nuevo de esta etiqueta, y iOS pide el suyo para mostrar las imágenes de inicio.
    other: { "apple-mobile-web-app-capable": "yes" },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: LAUNCH_BACKGROUND.light },
    { media: "(prefers-color-scheme: dark)", color: LAUNCH_BACKGROUND.dark },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  return (
    <html lang={locale} className={`${inter.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: LAUNCH_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-dvh">
        <Splash />
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <NextIntlClientProvider>{children}</NextIntlClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
