// Formats d'affichage, identiques au prototype : prix, quantités, distances.

import { Ingredient, Unit } from '../data/model';

// « 12,40 € », avec une espace insécable : le « € » ne passe jamais seul à la ligne.
export const euro = (n: number) => n.toFixed(2).replace('.', ',') + ' €';

// Version lue par VoiceOver : « 1 euro 35 », « 2 euros 08 » (et non « 2 euros 8 », qu'on entendrait 2,80 €), « 12 euros ».
export const euroSpoken = (n: number) => {
  const cents = Math.round(n * 100);
  const e = Math.floor(cents / 100);
  const c = cents % 100;
  return c ? `${e} euro${e > 1 ? 's' : ''} ${String(c).padStart(2, '0')}` : `${e} euro${e > 1 ? 's' : ''}`;
};

const decimal = (n: number) => String(n).replace('.', ',');

// Lit un nombre saisi (« 1,89 », « 1.89 € », « 200 ») ; null si ce n'est pas un nombre.
export function parseNumber(text: string): number | null {
  const n = parseFloat(text.replace(/\s|€/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

export function unitText(q: number, unit: Unit) {
  if (unit === 'g') return q >= 1000 ? `${decimal(+(q / 1000).toFixed(2))} kg` : `${q} g`;
  if (unit === 'ml') return q >= 1000 ? `${decimal(+(q / 1000).toFixed(2))} L` : `${q} ml`;
  return `${q} ${q > 1 ? 'pièces' : 'pièce'}`;
}

// Quantité dans la liste de courses : « 2 × 400 g », « 6 », « 3 pièces ».
export function listQty(i: Ingredient, packs: number) {
  const times = packs > 1 ? `${packs} × ` : '';
  if (i.unit === 'pc') return i.pack > 1 ? `${times}${i.pack}` : unitText(packs, 'pc');
  return `${times}${unitText(i.pack, i.unit)}`;
}

// Quantité recalculée pour un autre nombre de portions : 133,3 g → 135 g, 7,5 ml → 8 ml, jamais 0.
const niceAmount = (q: number) => (q >= 100 ? Math.round(q / 5) * 5 : Math.max(1, Math.round(q)));

// Quantité dans une recette : « 2 boîtes », « 40 cl », « 2 c. à s. », « 1 pièce ».
export function recipeQty(i: Ingredient, q: number) {
  if (i.show === 'boite') {
    const b = Math.round((q / i.pack) * 2) / 2;
    return `${decimal(b)} ${b > 1 ? 'boîtes' : 'boîte'}`;
  }
  if (i.show === 'cas') return `${Math.max(1, Math.round(q / 15))} c. à s.`;
  if (i.unit === 'pc') {
    const p = Math.round(q * 2) / 2;
    return `${decimal(p)} ${p > 1 ? 'pièces' : 'pièce'}`;
  }
  const n = niceAmount(q);
  if (i.unit === 'ml') return n >= 100 ? `${decimal(+(n / 10).toFixed(1))} cl` : `${n} ml`;
  return unitText(n, 'g');
}

// Quantité d'un ingrédient dans le brouillon d'une recette : « 2 × 400 g » si c'est un nombre entier de conditionnements.
export function draftQty(i: Ingredient, q: number) {
  if (i.unit === 'pc' || i.show) return recipeQty(i, q);
  const n = q / i.pack;
  return n > 1 && n === Math.round(n) ? `${n} × ${unitText(i.pack, i.unit)}` : unitText(q, i.unit);
}

// « 650 m », « 1,2 km »
export const distance = (m: number) => (m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`);

// Minutes à pied, à 80 m par minute comme dans le prototype.
export const walkMinutes = (m: number) => Math.max(1, Math.round(m / 80));
