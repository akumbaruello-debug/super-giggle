import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { LocaleProvider } from "@/lib/i18n/LocaleProvider";
import { getLocale } from "@/lib/i18n/getLocale";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
});

// Applies the persisted theme before first paint to avoid a flash of the
// wrong theme. Mirrors ThemeProvider's storage key and fallback logic.
const themeInitScript = `(function(){try{var t=localStorage.getItem('theme');var d=t==='dark'||(t!=='light'&&window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches);var r=document.documentElement;r.classList.toggle('dark',d);r.classList.toggle('light',!d);}catch(e){}})();`;

export const metadata: Metadata = {
  title: "Ticketing System",
  description: "Internal ticketing and support platform",
};

// Applies the persisted locale to <html lang> before first paint so SSR and
// the client agree, avoiding hydration mismatch on translated text.
const localeInitScript = `(function(){try{var m=document.cookie.match(/(?:^|; )NEXT_LOCALE=(en|id)(?:;|$)/);var l=m?m[1]:(localStorage.getItem('locale')||'en');document.documentElement.lang=l;}catch(e){}})();`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();

  return (
    <html lang={locale} className="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script
          dangerouslySetInnerHTML={{ __html: localeInitScript }}
        />
      </head>
      <body className={`${inter.className} h-full antialiased`}>
        <LocaleProvider initialLocale={locale}>
          <ThemeProvider>{children}</ThemeProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}