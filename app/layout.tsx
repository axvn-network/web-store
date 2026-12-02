import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import '../styles/globals.css';
import Header from '@/components/store/Header';
import Footer from '@/components/store/Footer';
import MobileBottomNav from '@/components/store/MobileBottomNav';
import StoreShell from '@/components/store/StoreShell';
import { LanguageProvider } from '@/lib/languageContext';
import { ThemeProvider } from '@/lib/themeContext';
import { CustomerProvider } from '@/lib/customerContext';

const inter = Inter({
  subsets: ['latin', 'vietnamese'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Betashop – Nền Tảng Cloud VPS, Proxy & Dịch Vụ Số Đa Nhà Cung Cấp',
  description: 'Hệ thống cung cấp Cloud Server & VPS Quốc tế, Proxy 4G/Dân cư tốc độ cao, Tài khoản Ads, Dịch vụ MMO và Phần mềm bản quyền giao tự động 24/7.',
  keywords: 'cloud vps, proxy 4g, proxy dan cu, tai khoan quang cao, via xmdt, dich vu mmo, phan mem ban quyen, betashop',
  manifest: '/manifest.json',
  icons: {
    icon: '/icon.png',
    apple: '/icon-192.png',
  },
  other: {
    'mobile-web-app-capable': 'yes',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#f53d2d',
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi" className={`${inter.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <style
          dangerouslySetInnerHTML={{
            __html: `.nl-wrap,#nl-card,#nl-badge,.nl-card{display:none!important;visibility:hidden!important;pointer-events:none!important;}`,
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var c = localStorage.getItem('betashop_primary_color');
                if (c) {
                  document.documentElement.style.setProperty('--color-primary', c);
                }
                var h = document.head;
                if (h) {
                  for (var i = h.childNodes.length - 1; i >= 0; i--) {
                    var n = h.childNodes[i];
                    if ((n.nodeType === 8 && n.nodeValue && n.nodeValue.indexOf('Netlify') !== -1) || (n.nodeType === 3 && !n.nodeValue.trim())) {
                      h.removeChild(n);
                    }
                  }
                }
              } catch(e) {}
            `,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-[#f5f5fa] text-gray-900 font-sans" suppressHydrationWarning>
        <ThemeProvider>
          <LanguageProvider>
            <CustomerProvider>
              <StoreShell>{children}</StoreShell>
            </CustomerProvider>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
