import { Outlet, ScrollRestoration } from 'react-router';
import { SessionWatcher } from '@/shared/auth/SessionWatcher';
import { StatusBanners } from '@/shared/ui/StatusBanners';
import { Toaster } from '@/shared/ui/Toaster';
import { UpdatePrompt } from './UpdatePrompt';

export function RootLayout() {
  return (
    <>
      <UpdatePrompt />
      <StatusBanners />
      <SessionWatcher />
      <Toaster />
      <Outlet />
      <ScrollRestoration />
    </>
  );
}
