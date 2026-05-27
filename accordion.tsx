import { useEffect, useState } from "react";

/**
 * Renders children only after client hydration. Avoids SSR/CSR mismatches
 * for views that depend on localStorage or Date.now().
 */
export function ClientOnly({ children, fallback = null }: { children: React.ReactNode; fallback?: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  if (!ready) return <>{fallback}</>;
  return <>{children}</>;
}