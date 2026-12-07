import React from 'react';
import { AppLayout } from '@/components/AppLayout';

export default function AuthenticatedLayout({ children }) {
  return <AppLayout>{children}</AppLayout>;
}
