// Petites opérations sur les listes du formulaire de recette (ingrédients, étapes), sans modifier la liste d'origine.

// Déplace l'élément `index` d'un cran vers le haut (-1) ou le bas (+1) ; rien ne bouge au bord.
export function moveItem<T>(list: readonly T[], index: number, direction: -1 | 1): T[] {
  const to = index + direction;
  if (index < 0 || index >= list.length || to < 0 || to >= list.length) return [...list];
  const next = [...list];
  [next[index], next[to]] = [next[to], next[index]];
  return next;
}

export const replaceItem = <T>(list: readonly T[], index: number, item: T): T[] => list.map((x, i) => (i === index ? item : x));

export const removeItem = <T>(list: readonly T[], index: number): T[] => list.filter((_, i) => i !== index);

// Étiquettes proposées dans le formulaire : celles de Mise, puis celles déjà utilisées dans ses recettes, sans doublon.
export const BASE_TAGS = ['rapide', 'pas cher', 'batch', 'végé', 'protéiné', 'léger', 'béninois', 'petit-déj', 'goûter'];
export function tagOptions(recipeTags: readonly string[][], selected: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const t of [...BASE_TAGS, ...recipeTags.flat(), ...selected]) {
    const key = t.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(t.trim().toLowerCase());
  }
  return out;
}

// Étiquette écrite à la main : en minuscules comme les autres, 24 caractères au plus. null : vide.
export function cleanTag(text: string): string | null {
  const t = text.replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 24);
  return t || null;
}
