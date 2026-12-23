import { useEffect, type PropsWithChildren } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient, setupQueryFocusManager } from '@/lib/query-client';

export function QueryProvider({ children }: PropsWithChildren) {
  useEffect(() => {
    const cleanup = setupQueryFocusManager();
    return cleanup;
  }, []);

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
