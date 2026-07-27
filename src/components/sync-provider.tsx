'use client';

import { useAutoSync } from '@/hooks/use-database';

export function SyncProvider({ children }: { children: React.ReactNode }) {
  useAutoSync();
  return <>{children}</>;
}
