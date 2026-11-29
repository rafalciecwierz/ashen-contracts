import { NextIntlClientProvider } from 'next-intl';
import type { Metadata } from 'next';
import { EB_Garamond, Metamorphous } from 'next/font/google';
import './globals.css';
import { getLocale, getMessages, getTranslations } from 'next-intl/server';

// next/font self-hosts the files and gives each family a generated name, so
// the theme.css tokens can't name 'Metamorphous'/'EB Garamond' directly: globals.css
// points --font-heading/--font-body at these variables instead.
// latin-ext: the game will be translated into Polish (docs/DESIGN.md).
// Metamorphous has one weight; EB Garamond is a variable font.
const metamorphous = Metamorphous({
  variable: '--font-metamorphous',
  weight: '400',
  subsets: ['latin', 'latin-ext'],
});

const ebGaramond = EB_Garamond({
  variable: '--font-eb-garamond',
  subsets: ['latin', 'latin-ext'],
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta');

  return {
    title: { default: t('title'), template: `%s · ${t('title')}` },
    description: t('description'),
  };
}

export default async function RootLayout({ children }: LayoutProps<'/'>) {
  const locale = await getLocale();
  const messages = await getMessages();

  return (
    <html
      lang={locale}
      className={`${metamorphous.variable} ${ebGaramond.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-bg text-ink font-body">
        <NextIntlClientProvider locale={locale} messages={messages}>
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
