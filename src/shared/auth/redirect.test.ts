import { describe, expect, it } from 'vitest';
import { homePathFor, loginPathWithRedirect, safeRedirect } from './redirect';

describe('homePathFor', () => {
  it('envoie chaque rôle vers sa page d’accueil', () => {
    expect(homePathFor('ADMIN')).toBe('/');
    expect(homePathFor('MANAGER')).toBe('/');
    expect(homePathFor('SALES')).toBe('/ventes');
    expect(homePathFor('WAREHOUSE')).toBe('/stock');
  });
});

describe('safeRedirect', () => {
  it('accepte un chemin interne avec paramètres', () => {
    expect(safeRedirect('/clients?page=2')).toBe('/clients?page=2');
  });

  it('refuse les redirections externes', () => {
    expect(safeRedirect('https://exemple.com')).toBeNull();
    expect(safeRedirect('//exemple.com')).toBeNull();
    expect(safeRedirect('/\\exemple.com')).toBeNull();
    expect(safeRedirect('javascript:alert(1)')).toBeNull();
  });

  it('refuse un chemin que le navigateur lirait comme un autre site (tabulation, saut de ligne, antislash)', () => {
    expect(safeRedirect('/\t/exemple.com')).toBeNull();
    expect(safeRedirect('/\n/exemple.com')).toBeNull();
    expect(safeRedirect('/\t\\exemple.com')).toBeNull();
  });

  it('renvoie le chemin tel que le navigateur le lira', () => {
    expect(safeRedirect('/cli\tents')).toBe('/clients');
    expect(safeRedirect('/con\tnexion')).toBeNull();
  });

  it('refuse les pages de connexion (boucle)', () => {
    expect(safeRedirect('/connexion')).toBeNull();
    expect(safeRedirect('/connexion/code')).toBeNull();
    expect(safeRedirect('/connexion?redirect=/clients')).toBeNull();
  });

  it('refuse une valeur vide', () => {
    expect(safeRedirect(null)).toBeNull();
    expect(safeRedirect('')).toBeNull();
  });
});

describe('loginPathWithRedirect', () => {
  it('garde la page demandée', () => {
    expect(loginPathWithRedirect('/clients?page=2')).toBe('/connexion?redirect=%2Fclients%3Fpage%3D2');
  });

  it('n’ajoute pas de redirection pour l’accueil', () => {
    expect(loginPathWithRedirect('/')).toBe('/connexion');
  });

  it('ajoute le motif de déconnexion', () => {
    expect(loginPathWithRedirect('/stock', 'idle')).toBe('/connexion?redirect=%2Fstock&motif=inactivite');
    expect(loginPathWithRedirect('/', 'expired')).toBe('/connexion?motif=expiree');
  });
});
