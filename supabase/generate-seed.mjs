// Run from the project root: node --import tsx supabase/generate-seed.mjs
import { PROPERTIES } from '../src/lib/data.ts';
import { COMMUNES } from '../src/lib/types.ts';
import { writeFileSync } from 'node:fs';
const literal = value => "'" + String(value).replaceAll("'", "''") + "'";
let sql = '-- Generated from src/lib/data.ts: 21 synthetic properties; no commercial listings.\nbegin;\n';
COMMUNES.forEach((name,index) => { sql += `insert into public.communes(id,name) values(${index+1},${literal(name)}) on conflict(id) do update set name=excluded.name;\n`; });
for (const p of PROPERTIES) {
 const fields = ['id','commune_id','slug','title','price_uf','usable_m2','total_m2','bedrooms','bathrooms','latitude','longitude','status','published','details'];
 const values = [literal(p.id),COMMUNES.indexOf(p.commune)+1,literal(p.slug),literal(p.title),p.priceUf,p.usableM2,p.totalM2,p.bedrooms,p.bathrooms,p.latitude,p.longitude,literal(p.status),'true',literal(JSON.stringify(p))+'::jsonb'];
 sql += `insert into public.properties(${fields.join(',')}) values(${values.join(',')}) on conflict(id) do update set ${fields.slice(1).map(f=>`${f}=excluded.${f}`).join(',')};\n`;
 sql += `delete from public.property_amenities where property_id=${literal(p.id)};\n`;
 for (const name of p.amenities) {
  sql += `insert into public.amenities(name) values(${literal(name)}) on conflict(name) do nothing;\n`;
  sql += `insert into public.property_amenities(property_id,amenity_id) select ${literal(p.id)},id from public.amenities where name=${literal(name)} on conflict do nothing;\n`;
 }
 sql += `delete from public.property_media where property_id=${literal(p.id)};\n`;
 p.gallery.forEach((url,index)=>{sql += `insert into public.property_media(property_id,url,kind,ordinal) values(${literal(p.id)},${literal(url)},'image',${index});\n`;});
}
writeFileSync(new URL('./seed.sql',import.meta.url), sql+'commit;\n');
console.log(`Generated seed: ${PROPERTIES.length} properties / ${COMMUNES.length} communes.`);
