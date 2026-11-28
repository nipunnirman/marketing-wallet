import Link from 'next/link';
import PwaRegister from '@/components/PwaRegister';
import './globals.css';

export const metadata = {
  title: 'Marketing Wallet',
  description: 'Project-by-project income and expenses for a marketing business',
  applicationName: 'Marketing Wallet',
  appleWebApp: { capable: true, title: 'Wallet', statusBarStyle: 'default' },
  icons: { apple: '/icons/apple-touch-icon.png' },
  formatDetection: { telephone: false },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#2f5bea',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <header className="topbar">
          <Link href="/" className="brand">
            <img src="/icons/icon-192.png" alt="" className="brand-mark" /> Marketing Wallet
          </Link>
          <PwaRegister />
        </header>
        <main className="container">{children}</main>
      </body>
    </html>
  );
}
