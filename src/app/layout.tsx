import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
  weight: ['400', '500', '600', '700', '800'],
});

export const metadata: Metadata = {
  title: 'gtnelqotun — Weltweiter KI-Immobilienfinder',
  description:
    'Finde dein Traumhaus überall auf der Welt mit KI-Chat, dynamischem Formular, Amazon-Style Übersicht und persönlichem KI-Buddy.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="de" className={jakarta.variable} suppressHydrationWarning>
      <body className="font-sans antialiased bg-[#FAF9F6] text-[#141413] dark:bg-[#0F1115] dark:text-[#F4F3EF] transition-colors duration-200 selection:bg-[#D96B43]/25">
        {children}
      </body>
    </html>
  );
}
