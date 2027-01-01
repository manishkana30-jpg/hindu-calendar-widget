import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'Push Notification Test Console',
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminPushTestLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
