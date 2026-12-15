/**
 * Les numéros arrivent normalisés en E.164 (« +261331234567 ») : on ne fait que l'affichage,
 * au format +261 XX XX XXX XX.
 */
const NBSP = String.fromCharCode(0xa0);
const MG_INTERNATIONAL = /^\+261(\d{2})(\d{2})(\d{3})(\d{2})$/;
const MG_NATIONAL = /^0(\d{2})(\d{2})(\d{3})(\d{2})$/;

const compact = (phone: string) => phone.replace(/[\s.\-()]/g, '');

/**
 * « +261331234567 » → « +261 33 12 345 67 ». Espaces insécables par défaut (affichage) ;
 * séparateur « ' ' » pour pré-remplir un champ de saisie. Autre format : renvoyé tel quel.
 */
export function formatPhone(phone: string, separator: string = NBSP): string {
  const value = compact(phone);
  const international = MG_INTERNATIONAL.exec(value);
  if (international) return ['+261', ...international.slice(1)].join(separator);
  const national = MG_NATIONAL.exec(value);
  if (national) return [`0${national[1] ?? ''}`, ...national.slice(2)].join(separator);
  return phone.trim();
}

/** Lien d'appel : « tel:+261331234567 ». */
export function phoneHref(phone: string): string {
  return `tel:${compact(phone)}`;
}

/** Lien WhatsApp (wa.me) : uniquement pour un numéro international ; `text` = message prérempli. */
export function whatsappHref(phone: string, text?: string): string | null {
  const value = compact(phone);
  if (!/^\+\d{8,15}$/.test(value)) return null;
  const base = `https://wa.me/${value.slice(1)}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

/**
 * « +261331234567 » → « 033 12 345 67 », pour un export CSV : un « + » en tête serait lu comme une formule par Excel.
 * Autre format : comme formatPhone.
 */
export function formatPhoneNational(phone: string): string {
  const international = MG_INTERNATIONAL.exec(compact(phone));
  if (!international) return formatPhone(phone, ' ');
  return `0${international.slice(1).join(' ')}`;
}
