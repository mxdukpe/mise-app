import { describe, expect, it } from '@jest/globals';
import { RECIPES } from '../data/demo';
import { loadIngredients, loadRecipes } from './catalog';
import { EPOCH } from './epoch';
import { migrate } from './schema';
import { refreshDemo } from './seed';
import { memoryDb } from './memoryDb';

// Remet une recette de départ dans son ancienne version, comme sur un téléphone installé avant la phase 2.
async function makeOld(db: ReturnType<typeof memoryDb>, id: string, updatedAt = EPOCH) {
  await db.execAsync('INSERT INTO sync_flag VALUES (1)');
  await db.runAsync("UPDATE recipe SET steps = '[\"Ancienne étape.\"]', updated_at = ?, dirty = 0 WHERE id = ?", [updatedAt, id]);
  await db.runAsync('DELETE FROM recipe_ingredient WHERE recipe_id = ? AND position > 2', [id]);
  await db.execAsync('DELETE FROM sync_flag');
}

describe('mise à jour des recettes de départ (migration 4)', () => {
  it('donne les vraies recettes à une nouvelle installation, sans rien marquer comme modifié', async () => {
    const db = memoryDb();
    await migrate(db);
    const recipes = await loadRecipes(db);
    expect(recipes.map((r) => r.id).sort()).toEqual(RECIPES.map((r) => r.id).sort());
    expect(recipes.find((r) => r.id === 'atassi')!.steps.length).toBeGreaterThan(3);
    // Rien n'a été réécrit après la création : un nouveau téléphone n'écrase pas les recettes du compte.
    const changed = await db.getAllAsync<{ id: string }>('SELECT id FROM recipe WHERE updated_at != ?', [EPOCH]);
    expect(changed).toEqual([]);
    expect((await loadIngredients(db)).telibo.price).toEqual({ afrique: 4.5 });
  });

  it('réécrit une recette restée telle quelle, et envoie le changement', async () => {
    const db = memoryDb();
    await migrate(db);
    await makeOld(db, 'curry');
    await refreshDemo(db);
    const curry = (await loadRecipes(db)).find((r) => r.id === 'curry')!;
    expect(curry).toMatchObject({ steps: RECIPES[0].steps, ingredients: RECIPES[0].ingredients });
    const row = await db.getFirstAsync<{ updated_at: string; dirty: number }>("SELECT updated_at, dirty FROM recipe WHERE id = 'curry'");
    expect(row).toMatchObject({ dirty: 1 });
    expect(row!.updated_at).not.toBe(EPOCH);
  });

  it('ne touche pas une recette de départ modifiée par l’utilisatrice', async () => {
    const db = memoryDb();
    await migrate(db);
    await makeOld(db, 'pesto', '2026-11-20T10:00:00.000Z');
    await refreshDemo(db);
    expect((await loadRecipes(db)).find((r) => r.id === 'pesto')!.steps).toEqual(['Ancienne étape.']);
  });

  it('ajoute les ingrédients et les prix qui manquent', async () => {
    const db = memoryDb();
    await migrate(db);
    await db.runAsync("DELETE FROM ingredient_price WHERE ingredient_id = 'plantain' AND store = 'afrique'");
    await db.runAsync("DELETE FROM recipe WHERE id = 'gari'");
    await refreshDemo(db);
    expect((await loadIngredients(db)).plantain.price).toEqual({ auchan: 0.99, afrique: 0.8 });
    expect((await loadRecipes(db)).some((r) => r.id === 'gari')).toBe(true);
  });
});
