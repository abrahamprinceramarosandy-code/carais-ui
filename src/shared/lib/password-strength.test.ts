import { describe, expect, it } from 'vitest';
import { passwordStrength } from './password-strength';

describe('passwordStrength', () => {
  it('signale un mot de passe de moins de 8 caractères', () => {
    expect(passwordStrength('')).toEqual({ level: 'tooShort', score: 0 });
    expect(passwordStrength('Ab1!xyz')).toEqual({ level: 'tooShort', score: 0 });
  });

  it('juge faibles les mots de passe simples', () => {
    expect(passwordStrength('motdepasse').level).toBe('weak');
    expect(passwordStrength('12345678901234').level).toBe('weak');
    expect(passwordStrength('aaaaaaaaaaaa').level).toBe('weak');
  });

  it('monte avec la variété des caractères', () => {
    expect(passwordStrength('Motdepasse1').level).toBe('fair');
    expect(passwordStrength('Motdepasse1!').level).toBe('strong');
    expect(passwordStrength('Mdp2026!').level).toBe('good');
  });

  it('récompense la longueur', () => {
    expect(passwordStrength('Antananarivo2026').level).toBe('good');
  });
});
