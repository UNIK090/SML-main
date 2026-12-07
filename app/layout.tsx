import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { PreferencesProvider } from '@/components/preferences'
import { RecentlyViewedProvider } from '@/components/store/recently-viewed'
import './globals.css'

export const metadata: Metadata = {
  title: 'SRI MAHA LAXMI JEWELLERS | Fine Jewellery',
  description: 'Hand-picked gold, diamond and temple jewellery. Browse the collection online and order directly from the shop.',
  generator: 'v0.app',
  icons: {
    icon: [{ url: '/api/brand?kind=favicon', type: 'image/png' }],
    apple: [{ url: '/api/brand?kind=favicon', type: 'image/png' }],
  },
}
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  colorScheme: 'light',
  themeColor: '#fbf7f0',
}
// Applies the stored theme before first paint. Runs inline and synchronously,
// before React hydrates.
const APPLY_THEME = `
(function () {
  var root = document.documentElement;
  var adminMode = location.pathname === '/admin';
  if (adminMode) root.dataset.adminMode = 'true';
  else delete root.dataset.adminMode;
  root.dataset.theme = 'light';
  root.dataset.lang = 'en';
  root.style.colorScheme = 'light';
  root.classList.remove('dark');
  try {
    var raw = localStorage.getItem('aurum-prefs');
    var prefs = raw ? JSON.parse(raw) : null;
    var theme = prefs && prefs.version === 3 && prefs.theme === 'dark' ? 'dark' : 'light';
    var language = prefs && prefs.language === 'te' ? 'te' : 'en';
    root.dataset.theme = theme;
    root.dataset.lang = language;
    root.style.colorScheme = adminMode ? theme : 'light';
    root.classList.toggle('dark', adminMode && theme === 'dark');
  } catch (e) {}
})();
`

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: APPLY_THEME }} />
      </head>
      <body className="antialiased">
        <PreferencesProvider>
          <RecentlyViewedProvider>{children}</RecentlyViewedProvider>
        </PreferencesProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
