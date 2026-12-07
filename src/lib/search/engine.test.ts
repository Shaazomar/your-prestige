import test from "node:test";
import assert from "node:assert/strict";
import { buildIndex, search, queryTokens, type SearchDoc } from "./engine";

const doc = (id: string, name: string, extra: Partial<SearchDoc> = {}): SearchDoc => ({
  id, name, brand: "Jaquar", category: "Sanitaryware", parentCategory: "Bathware", collection: "", codes: [], size: "",
  color: "", finish: "", material: "", featured: false, views: 0, ...extra,
});

const index = buildIndex([
  doc("mixer", "Single Lever Basin Mixer", { category: "Faucets", featured: true, views: 99, codes: ["ARI-CHR-39011B"] }),
  doc("basin", "Table Top Basin - White", { color: "White" }),
  doc("waste", "Basin Waste Coupling", { category: "Bath Fittings" }),
  doc("wc", "Rimless Wall Hung WC", { brand: "Essco" }),
  doc("shower", "Round Overhead Shower", { category: "Showers" }),
  doc("tube", "Shower Tube 1.5m", { category: "Showers" }),
  doc("tub", "Freestanding Bathtub", { category: "Bathtubs" }),
  doc("tile", "Endless Epoque Black", { brand: "Monolith", category: "Tiles", parentCategory: "", size: "800X1600", finish: "High Glossy" }),
  doc("geyser", "Britta 15 Litre", { brand: "Essco", category: "Water Heaters" }),
]);
const ids = (q: string) => search(index, q).ids;

test("the thing asked for comes before its parts", () => {
  assert.equal(ids("basin")[0], "basin");
  assert.equal(ids("wash basin")[0], "basin");
  assert.equal(ids("basin mixer")[0], "mixer");
});

test("every word must match", () => {
  assert.deepEqual(ids("white basin"), ["basin"]);
  assert.deepEqual(ids("essco wc"), ["wc"]);
  assert.deepEqual(ids("white shower"), []);
});

test("common names, sizes, codes and typos", () => {
  assert.deepEqual(ids("toilet"), ["wc"]);
  assert.deepEqual(ids("geyser"), ["geyser"]);
  assert.deepEqual(ids("black tiles 800 x 1600 mm"), ["tile"]);
  assert.deepEqual(ids("ari chr 39011b"), ["mixer"]);
  assert.deepEqual(ids("tub"), ["tub"]);
  const r = search(index, "shwoer");
  assert.equal(r.corrected, "shower");
  assert.equal(r.ids[0], "shower");
});

test("nonsense finds nothing", () => {
  assert.deepEqual(ids("zzzzqqqq"), []);
  assert.deepEqual(ids("   "), []);
  assert.deepEqual(queryTokens("show me the showers"), ["shower"]);
});

test("accessories and other brands' mentions rank below or drop out", () => {
  const i = buildIndex([
    doc("roll", "Toilet Roll Holder", { category: "Accessories" }),
    doc("pan", "Rimless Wall Hung WC"),
    doc("other", "Hand Shower - Essco by Jaquar", { brand: "Essco", category: "Showers" }),
    doc("own", "Hand Shower", { category: "Showers" }),
  ]);
  assert.equal(search(i, "toilet").ids[0], "pan");
  assert.deepEqual(search(i, "jaquar shower").ids, ["own"]);
});

test("singular and plural give identical results", () => {
  for (const [one, many] of [["basin", "basins"], ["shower", "showers"], ["bathtub", "bathtubs"], ["toilet", "toilets"], ["wash basin", "wash basins"], ["white basin", "white basins"]]) {
    assert.deepEqual(ids(many), ids(one), many);
  }
});
