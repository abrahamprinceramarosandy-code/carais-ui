/** Mot avec un chiffre et un tiret : numéro de document (« BC-2026-0001 »), référence… */
const isNumberWord = (word: string) => word.includes('-') && /\d/.test(word);

/**
 * Texte de titre dont les numéros de document ne sont jamais coupés en fin de ligne : le navigateur coupe sinon
 * après un tiret (« Bon de commande BC- » / « 2026-0001 » sur téléphone).
 */
export function NoBreakNumbers({ text }: { text: string }) {
  return text.split(/(\s+)/).map((part, index) =>
    isNumberWord(part) ? (
      // Les morceaux d'un titre ne changent pas d'ordre : la position suffit comme clé
      <span key={index} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      part
    ),
  );
}
