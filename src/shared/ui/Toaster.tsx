import { Toaster as SonnerToaster } from 'sonner';

export function Toaster() {
  return (
    <SonnerToaster
      position="top-center"
      duration={4000}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            'flex w-full items-center gap-3 rounded-control border border-border bg-surface px-4 py-3 text-sm font-medium text-text shadow-overlay md:w-90',
        },
      }}
    />
  );
}
