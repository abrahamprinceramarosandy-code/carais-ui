import { describe, expect, it } from 'vitest';
import { ApiError, toApiError, unwrap, unwrapEmpty } from './errors';

const response = (status: number) => new Response(null, { status });

describe('toApiError (parseur tolérant)', () => {
  it('lit le corps d’erreur de l’API (message + erreurs par champ)', () => {
    const error = toApiError(422, {
      statusCode: 422,
      message: 'Certains champs sont invalides.',
      errors: { identifier: ['identifier should not be empty'], password: ['trop court', 42] },
    });
    expect(error.status).toBe(422);
    expect(error.message).toBe('Certains champs sont invalides.');
    expect(error.fieldErrors).toEqual({
      identifier: ['identifier should not be empty'],
      password: ['trop court'],
    });
  });

  it('accepte un message sous forme de tableau (NestJS)', () => {
    expect(toApiError(400, { message: ['a', 'b'] }).message).toBe('a b');
  });

  it('accepte une erreur de champ en simple chaîne', () => {
    expect(toApiError(422, { errors: { name: 'Obligatoire' } }).fieldErrors).toEqual({
      name: ['Obligatoire'],
    });
  });

  it('lit les doublons du 409', () => {
    expect(toApiError(409, { message: 'Client semblable', duplicates: [{ id: '1' }] }).duplicates).toEqual([
      { id: '1' },
    ]);
  });

  it('ne plante jamais sur un corps inattendu', () => {
    for (const body of [undefined, null, 'texte brut', 42, [], { errors: 'x', message: 3 }]) {
      const error = toApiError(500, body);
      expect(error).toBeInstanceOf(ApiError);
      expect(error.fieldErrors).toBeTypeOf('object');
    }
    expect(toApiError(502, 'Bad Gateway').message).toBe('Bad Gateway');
  });
});

describe('unwrap / unwrapEmpty', () => {
  it('renvoie les données d’une réponse réussie', async () => {
    await expect(unwrap(Promise.resolve({ data: { id: 1 }, response: response(200) }))).resolves.toEqual({
      id: 1,
    });
  });

  it('lève une ApiError avec le statut HTTP', async () => {
    const request = Promise.resolve({ error: { message: 'Client introuvable.' }, response: response(404) });
    await expect(unwrap(request)).rejects.toMatchObject({ status: 404, message: 'Client introuvable.' });
  });

  it('transforme une panne réseau en ApiError de statut 0', async () => {
    const error = await unwrap(Promise.reject(new TypeError('Failed to fetch'))).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 0, isNetworkError: true });
  });

  it('laisse passer une annulation volontaire', async () => {
    const abort = new DOMException('Aborted', 'AbortError');
    await expect(unwrap(Promise.reject(abort))).rejects.toBe(abort);
  });

  it('accepte une réponse 204 sans corps', async () => {
    await expect(unwrapEmpty(Promise.resolve({ response: response(204) }))).resolves.toBeUndefined();
  });
});
