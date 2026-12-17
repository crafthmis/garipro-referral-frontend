import React from 'react';
import '@/styles/globals.css';
import 'react-toastify/dist/ReactToastify.css';
import '@/styles/toast.css';
import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { ToastContainer } from 'react-toastify';
import ClientLayout from '@/components/ClientLayout';
import siteConfig from '@/config/siteConfig';
import { AuthProvider } from '@/contexts/AuthContext';
import { LoadingProvider } from '@/contexts/LoadingContext';
import { ThemeProvider as CustomThemeProvider } from '@/contexts/ThemeContext';
import { ToastProvider } from '@/contexts/ToastProvider';
import { OrientationProvider } from '@/hooks/useOrientation';

// The one app-wide font, self-hosted (src/fonts) so the build never downloads it. Exposed as --font-lexend; --font-sans (type.css) builds the stack from it.
const lexend = localFont({
  src: '../fonts/Lexend-Variable-latin.woff2',
  weight: '100 900',
  style: 'normal',
  display: 'swap',
  variable: '--font-lexend',
});

export const metadata: Metadata = {
  title: `${siteConfig.name} - ${siteConfig.description}`,
  description: siteConfig.description,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={lexend.variable} suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#065f46" />
      </head>
      <body>
        <LoadingProvider>
          <ToastProvider>
            <AuthProvider>
              <CustomThemeProvider>
                <OrientationProvider mobileBreakpoint={768}>
                  <ClientLayout>
                    {children}
                  </ClientLayout>
                </OrientationProvider>
              </CustomThemeProvider>
            </AuthProvider>
          </ToastProvider>
        </LoadingProvider>
        <ToastContainer
          position="top-right"
          autoClose={3500}
          hideProgressBar={false}
          newestOnTop={false}
          closeOnClick
          rtl={false}
          pauseOnFocusLoss
          draggable
          pauseOnHover
          theme="dark"
          limit={3}
        />
      </body>
    </html>
  );
}
