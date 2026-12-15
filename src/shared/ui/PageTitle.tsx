import { env } from '@/shared/config/env';

/** Titre de l'onglet du navigateur (React 19 place <title> dans <head>). */
export function PageTitle({ title }: { title: string }) {
  return <title>{`${title} – ${env.appName}`}</title>;
}
