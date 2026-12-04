// Transforme un export Overpass (JSON) en SQL pour la table osm_store de Supabase.
// Usage : node scripts/osm-vers-sql.mjs export.json > import.sql, puis coller import.sql dans l'éditeur SQL.
// L'export se fait depuis un ordinateur perso (les serveurs cloud sont bloqués par OpenStreetMap), voir supabase/README.md.
import { readFileSync } from 'node:fs';

const KEEP = ['name', 'brand', 'opening_hours', 'addr:housenumber', 'addr:street', 'addr:city'];
const quote = (s) => `'${String(s).replaceAll("'", "''")}'`;

const { elements = [] } = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const rows = elements
  .map((e) => ({ id: `${e.type}/${e.id}`, lat: e.lat ?? e.center?.lat, lon: e.lon ?? e.center?.lon, tags: e.tags ?? {} }))
  .filter((r) => typeof r.lat === 'number' && typeof r.lon === 'number')
  .map((r) => {
    const tags = Object.fromEntries(Object.entries(r.tags).filter(([k]) => KEEP.includes(k)));
    return `(${quote(r.id)}, ${r.lat}, ${r.lon}, ${quote(JSON.stringify(tags))}::jsonb)`;
  });

console.log('insert into public.osm_store (id, lat, lon, tags) values');
console.log(rows.join(',\n'));
console.log('on conflict (id) do update set lat = excluded.lat, lon = excluded.lon, tags = excluded.tags, imported_at = now();');
console.error(`${rows.length} supermarchés`);
