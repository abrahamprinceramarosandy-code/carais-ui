import { CircleAlert, CircleCheck } from 'lucide-react';
import { toast } from 'sonner';

/** Affichées par <Toaster />. */
export const notify = {
  success: (message: string) =>
    toast.success(message, {
      icon: <CircleCheck aria-hidden className="size-5 text-success" strokeWidth={2} />,
    }),
  error: (message: string) =>
    toast.error(message, {
      icon: <CircleAlert aria-hidden className="size-5 text-danger" strokeWidth={2} />,
    }),
};
