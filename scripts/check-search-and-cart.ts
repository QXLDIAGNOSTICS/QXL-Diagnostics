/**
 * Regression checks for audit fixes A02/A03/B01 (QXL-Website-Transformation-2027, 19 Dec 2026).
 * Run: npm run test:search-cart
 */
import assert from "node:assert/strict";
import { searchTests, searchableCatalogue, SYNONYMS } from "../src/lib/search/testSearch";
import { detectIncluded, PACKAGE_COMPONENTS } from "../src/lib/cart/overlap";
import { MASTER_CATALOGUE } from "../src/lib/masterCatalogue";
import { TESTS as HOME_TESTS } from "../src/home-collection/data/tests";

let passed = 0;
const check = (name: string, fn: () => void) => {
  fn();
  passed++;
  console.log(`ok  ${name}`);
};
const ids = new Set(MASTER_CATALOGUE.map((m) => m.id));
const top = (q: string) => searchTests(q).hits.map((h) => h.item.id);
const master = (id: string) => MASTER_CATALOGUE.find((m) => m.id === id)!;

check("synonym and package-component ids exist in the master catalogue", () => {
  const unknown = [...Object.values(SYNONYMS).flat(), ...Object.entries(PACKAGE_COMPONENTS).flat(2)].filter((i) => !ids.has(i));
  assert.deepEqual(unknown, []);
});
check("B01 'allergy' finds the allergy profile", () => assert.ok(top("allergy").includes("allergy-profile")));
check("B01 'ana' finds ANA tests, not anaemia", () => {
  assert.ok(top("ana").every((id) => id.startsWith("ana")));
  assert.ok(top("ana").length > 0);
});
check("B01 'pcod' returns results", () => assert.ok(top("pcod").length > 0));
check("B01 'tb test' never maps to an unrelated test", () => {
  const r = searchTests("tb test");
  assert.equal(r.hits.length, 0);
  assert.ok(r.help?.notListed);
});
check("B01 'hba1' ranks HbA1c first", () => assert.equal(top("hba1")[0], "hba1c"));
for (const [q, id] of [["haemogram", "cbc"], ["cholestrol", "lipid-profile"], ["vit d", "vitamin-d"], ["cbc", "cbc"]] as const) {
  check(`kept: '${q}' finds ${id}`, () => assert.ok(top(q).includes(id)));
}
check("A02 search prices equal master catalogue prices", () => {
  for (const item of searchableCatalogue()) assert.equal(item.price, master(item.id).price);
});
check("A03 Quick Fit + CBC + HbA1c -> two 'included' notices saving ₹630", () => {
  const lines = ["q-quick-fit", "cbc", "hba1c"].map((id) => ({ id, name: master(id).name, price: master(id).price }));
  const n = detectIncluded(lines);
  assert.deepEqual(n.map((x) => x.lineId).sort(), ["cbc", "hba1c"]);
  assert.equal(n.reduce((s, x) => s + x.saving, 0), master("cbc").price + master("hba1c").price);
});
check("A03 unrelated tests produce no notice", () => {
  assert.equal(detectIncluded(["cbc", "vitamin-d"].map((id) => ({ id, name: master(id).name, price: master(id).price }))).length, 0);
});
check("A02 home-collection pages use master prices", () => {
  const cbc = HOME_TESTS.find((t) => t.slug === "cbc-test")!;
  assert.equal(cbc.price, master("cbc").price);
});
console.log(`\n${passed} checks passed`);
