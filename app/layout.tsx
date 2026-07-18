'use client';
/**
 * Root layout (Arch §1): провайдеры + TMA-init + хосты Toast/Confirm.
 * 'use client' на корне — осознанно (ADR-1: SPA, Server Components
 * с данными не используются).
 */
import * as React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LazyMotion, domMax } from 'framer-motion';
import { Toaster, ConfirmHost } from '@/shared/ui';
import { useTmaInit } from '@/shared/tma/telegram';
import './globals.css';

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: 2,                    // reads: 2 ретрая (Arch §12)
        staleTime: 10_000,
        refetchOnWindowFocus: true,  // возврат из банка → форс-чек
      },
      mutations: { retry: 0 },       // деньги не ретраятся сами (Arch §12)
    },
  });
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const [qc] = React.useState(makeQueryClient);
  useTmaInit();

  return (
    <html lang="ru">
      <body className="bg-bg-base font-sans text-primary antialiased">
        <QueryClientProvider client={qc}>
          <LazyMotion features={domMax} strict={false}>
            <div className="mx-auto min-h-dvh w-full max-w-column wide:border-x wide:border-separator">
              {children}
            </div>
          </LazyMotion>
          <Toaster />
          <ConfirmHost />
        </QueryClientProvider>
      </body>
    </html>
  );
}
