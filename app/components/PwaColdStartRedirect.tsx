'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export function PwaColdStartRedirect() {
  const router = useRouter();

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

    if (!isStandalone) return;

    try {
      if (!window.sessionStorage.getItem('dt_pwa_boot_handled')) {
        window.sessionStorage.setItem('dt_pwa_boot_handled', '1');
        router.replace('/calendar');
      }
    } catch {
      router.replace('/calendar');
    }
  }, [router]);

  return null;
}

export default PwaColdStartRedirect;
