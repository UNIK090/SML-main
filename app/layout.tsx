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
  themeColor: '#f7f8fa',
}
// Applies the stored theme before first paint, so a dark-mode user never sees a
// flash of the light theme. Runs inline and synchronously, before React hydrates.
const APPLY_THEME = `
(function () {
  var root = document.documentElement;
  var adminMode = location.pathname === '/admin';
  if (adminMode) root.dataset.adminMode = 'true';
  else delete root.dataset.adminMode;
  root.dataset.theme = 'dark';
  root.dataset.lang = 'en';
  root.style.colorScheme = adminMode ? 'dark' : 'light';
  root.classList.toggle('dark', adminMode);
  try {
    var raw = localStorage.getItem('aurum-prefs');
    var prefs = raw ? JSON.parse(raw) : null;
    var theme = prefs && prefs.version === 2 && prefs.theme === 'light' ? 'light' : 'dark';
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
