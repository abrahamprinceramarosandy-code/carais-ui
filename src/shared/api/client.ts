import createClient, { type Middleware } from 'openapi-fetch';
import { emitUnauthorized } from '@/shared/auth/session-events';
import { env } from '@/shared/config/env';
import type { paths } from './schema';
import { serverWaking } from './server-waking';

// Sous /auth/, une 401 est une réponse métier (identifiants, code OTP…) ou est gérée par la
// requête de session (GET /auth/me) : seules les routes métier déclenchent la déconnexion.
const AUTH_PREFIX = '/api/v1/auth/';

const middleware: Middleware = {
  onRequest({ request }) {
    serverWaking.track(request);
  },
  onResponse({ request, response }) {
    serverWaking.untrack(request);
    const { pathname } = new URL(request.url);
    if (response.status === 401 && !pathname.startsWith(AUTH_PREFIX)) emitUnauthorized();
    return response;
  },
  onError({ request }) {
    serverWaking.untrack(request);
  },
};

export const api = createClient<paths>({
  baseUrl: env.apiBaseUrl || window.location.origin,
  credentials: 'include',
});

api.use(middleware);
