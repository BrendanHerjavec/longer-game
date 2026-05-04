import './globals.css';

export const metadata = {
  title: 'Longer? — Settle the argument',
  description: '1v1 streak trivia game. Which one is longer?',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#FFF8E7',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
