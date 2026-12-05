// Plats gourmands : mis en avant l'hiver et avec des enfants, plats « sages » en recul ; rien ne change l'été sans enfants
const test = require('node:test');
const assert = require('node:assert');
global.window = global;
require('../js/reconfort.js'); require('../js/gourmand.js'); require('../js/catalogue.js'); require('../js/saison.js');
const E = require('../js/engine.js');
E.ajouterIngredients([].concat(global.Gourmand.INGREDIENTS, global.Saison.INGREDIENTS, global.CatalogueExtra.INGREDIENTS));
E.ajouterRecettes(global.Reconfort.INGREDIENTS, global.Reconfort.RECETTES);
E.definirSaison(global.Saison.INGREDIENTS, global.Saison.RECETTES);
const ids = (s) => s.jours.flatMap((j) => ['dejeuner', 'diner'].map((x) => j[x] && !j[x].deRestes && j[x].recette)).filter(Boolean);
const famille = () => { const p = E.profilParDefaut(); p.foyer.enfants = [{ age: 6 }, { age: 9 }]; return p; };
function part(p, mois, n = 6) {
  E.definirMois(mois); E.definirRecents([]);
  let g = 0, sage = 0, tot = 0;
  for (let k = 0; k < n; k++) { const l = ids(E.genererSemaine(p, { seed: 200 + k })); tot += l.length; g += l.filter((i) => E.estGourmand(E.REC[i])).length; sage += l.filter((i) => /tofu|quinoa|dahl|papillote|^bowl/i.test(E.norm(E.REC[i].nom))).length; }
  E.definirMois(null);
  return { g: g / tot, sage: sage / tot };
}
test('les plats gourmands en famille sont chargés, avec un coût raisonnable', () => {
  assert.ok(global.Reconfort.RECETTES.length >= 20);
  for (const r of global.Reconfort.RECETTES) { assert.ok(E.REC[r.id], r.id); const c = E.coutPortion(E.REC[r.id]); assert.ok(c > 0.8 && c < 4.5, r.id + ' ' + c); assert.ok(E.estGourmand(E.REC[r.id])); }
});
test('pas de légume hors saison en hiver dans les plats gourmands', () => {
  for (const r of global.Reconfort.RECETTES) assert.deepStrictEqual(E.saisonRecette(E.REC[r.id], 12).hors, [], r.id);
});
test('hiver + enfants : surtout des plats gourmands, presque plus de tofu, quinoa, dahl, bowls', () => {
  const x = part(famille(), 12);
  assert.ok(x.g >= 0.55, 'part gourmande ' + x.g);
  assert.ok(x.sage <= 0.05, 'part « sage » ' + x.sage);
});
test('été sans enfants : pas de bonus gourmand', () => {
  E.definirMois(7);
  const p = E.profilParDefaut();
  assert.strictEqual(E.bonusGourmand(E.REC['rf-lasagnes-bolo'], p), 0);
  E.definirMois(null);
});
test('objectif perte de poids : bonus atténué sans enfants, mais les repas de famille restent gourmands', () => {
  E.definirMois(1);
  const seul = E.profilParDefaut(), seulP = E.profilParDefaut(); seulP.objectifs = ['perte'];
  const b = E.bonusGourmand(E.REC['rf-lasagnes-bolo'], seul), bp = E.bonusGourmand(E.REC['rf-lasagnes-bolo'], seulP);
  assert.ok(b > 1 && bp < b / 2, b + ' / ' + bp);
  E.definirMois(null);
  const fam = famille(); fam.objectifs = ['perte']; fam.coach = 'minceur';
  assert.ok(part(fam, 12).g >= 0.5, 'famille avec objectif minceur : ' + part(fam, 12).g);
});
test('d’une semaine à l’autre, les plats gourmands tournent', () => {
  E.definirMois(12);
  const p = famille();
  let h = [[], []]; const vus = new Set();
  for (let k = 0; k < 6; k++) { E.definirRecents(h[0].concat(h[1])); const l = ids(E.genererSemaine(p, { seed: 600 + k * 13 })); h = [h[1], l]; l.filter((i) => i.startsWith('rf-')).forEach((i) => vus.add(i)); }
  E.definirRecents([]); E.definirMois(null);
  assert.ok(vus.size >= 10, 'plats gourmands différents sur 6 semaines : ' + vus.size);
});
