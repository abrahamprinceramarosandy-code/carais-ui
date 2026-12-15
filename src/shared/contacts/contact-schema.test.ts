import { describe, expect, it } from 'vitest';
import { i18n } from '@/shared/i18n';
import { createContactSchema } from './contact-schema';

const schema = createContactSchema(i18n.getFixedT('fr'));
const contact = { name: 'Hery Rabe', position: '', phone: '', email: '' };

const issues = (values: typeof contact) => {
  const result = schema.safeParse(values);
  return result.success ? [] : result.error.issues.map((issue) => [issue.path.join('.'), issue.message]);
};

describe('createContactSchema', () => {
  it('exige un téléphone ou un e-mail, message sous le téléphone', () => {
    expect(issues(contact)).toEqual([['phone', 'Indiquez un téléphone ou un e-mail.']]);
  });

  it('accepte un téléphone seul ou un e-mail seul', () => {
    expect(issues({ ...contact, phone: '034 12 345 67' })).toEqual([]);
    expect(issues({ ...contact, email: 'hery@exemple.mg' })).toEqual([]);
  });

  it('signale aussi le nom manquant en même temps', () => {
    expect(issues({ ...contact, name: ' ' })).toEqual([
      ['name', 'Saisissez le nom de l’interlocuteur.'],
      ['phone', 'Indiquez un téléphone ou un e-mail.'],
    ]);
  });

  it('un téléphone fait d’espaces ne compte pas', () => {
    expect(issues({ ...contact, phone: '   ' })).toEqual([['phone', 'Indiquez un téléphone ou un e-mail.']]);
  });
});
