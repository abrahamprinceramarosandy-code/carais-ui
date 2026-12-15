import { describe, expect, it } from 'vitest';
import { quoteActions, quoteBadge, quotePrimaryAction } from './quote-status';

describe('quoteBadge', () => {
  it('affiche « Expiré » pour un devis envoyé dont la validité est passée', () => {
    expect(quoteBadge({ status: 'SENT', isExpired: true })).toBe('quoteExpired');
    expect(quoteBadge({ status: 'SENT', isExpired: false })).toBe('quoteSent');
  });

  it('garde le statut de l’API dans les autres cas', () => {
    expect(quoteBadge({ status: 'REFUSED', isExpired: false })).toBe('quoteRefused');
    expect(quoteBadge({ status: 'CONVERTED', isExpired: false })).toBe('quoteConverted');
  });
});

describe('quoteActions', () => {
  it('brouillon : modifier, envoyer, accepter, annuler, dupliquer ; ni refuser ni transformer', () => {
    expect(quoteActions('DRAFT')).toEqual({
      edit: true,
      send: true,
      accept: true,
      refuse: false,
      cancel: true,
      convert: false,
      duplicate: true,
    });
  });

  it('envoyé : accepter, refuser, transformer, annuler ; plus de modification', () => {
    expect(quoteActions('SENT')).toMatchObject({
      edit: false,
      send: false,
      accept: true,
      refuse: true,
      convert: true,
    });
  });

  it('accepté : transformer ou annuler', () => {
    expect(quoteActions('ACCEPTED')).toMatchObject({
      accept: false,
      refuse: false,
      cancel: true,
      convert: true,
    });
  });

  it.each(['REFUSED', 'CANCELLED', 'CONVERTED'] as const)('%s : seulement dupliquer', (status) => {
    expect(quoteActions(status)).toEqual({
      edit: false,
      send: false,
      accept: false,
      refuse: false,
      cancel: false,
      convert: false,
      duplicate: true,
    });
  });
});

describe('quotePrimaryAction', () => {
  it('propose l’étape suivante', () => {
    expect(quotePrimaryAction('DRAFT')).toBe('send');
    expect(quotePrimaryAction('SENT')).toBe('accept');
    expect(quotePrimaryAction('ACCEPTED')).toBe('convert');
    expect(quotePrimaryAction('CONVERTED')).toBeNull();
  });
});
