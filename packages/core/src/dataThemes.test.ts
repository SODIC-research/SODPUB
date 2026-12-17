import test from "node:test";
import assert from "node:assert/strict";
import { DATA_THEME_BASE, dataThemeCode, normalizeDataThemes } from "./dataThemes.js";
import { createMaterializedDcat, createMaterializedDcatApDe } from "./metadataMaterialization.js";
import { createPublicationMetadataDraft } from "./metadataStewardship.js";
import { parseTurtle, term } from "./rdf.js";

test("theme codes and official HTTP/HTTPS URIs normalize and deduplicate without reordering", () => {
  const values = [" econ ", DATA_THEME_BASE + "ECON", DATA_THEME_BASE.replace("http:", "https:") + "TRAN", "TRAN"];
  assert.deepEqual(normalizeDataThemes(values), ["ECON", "TRAN"]);
  assert.deepEqual(normalizeDataThemes(normalizeDataThemes(values)), ["ECON", "TRAN"]);
  assert.deepEqual(normalizeDataThemes([]), []);
});

test("unknown, foreign and double-encoded theme identifiers fail explicitly", () => {
  for (const value of ["", "A/>", "Transport", "NOT_A_THEME", "https://example.org/TRAN", DATA_THEME_BASE + "TRAN?x=1", DATA_THEME_BASE + "http%3A%2F%2Fpublications.europa.eu%2Fresource%2Fauthority%2Fdata-theme%2FECON", "http://publications.europa.eu.evil/resource/authority/data-theme/ECON"]) {
    assert.equal(dataThemeCode(value), null, value);
    assert.throws(() => normalizeDataThemes(["ECON", value]), /Invalid EU data theme/);
  }
});

test("existing drafts with full theme URIs produce exact canonical terms in both RDF files", () => {
  const draft = { ...createPublicationMetadataDraft({ jobId: "theme-regression", title: "Themes", description: "Fixture" }), themes: [DATA_THEME_BASE + "ECON", "TRAN", DATA_THEME_BASE.replace("http:", "https:") + "TRAN"] };
  for (const create of [createMaterializedDcat, createMaterializedDcatApDe]) {
    const turtle = create(draft);
    const values = parseTurtle(turtle).getQuads(null, term("dcat", "theme"), null, null).map((quad) => quad.object.value);
    assert.deepEqual(values, [DATA_THEME_BASE + "ECON", DATA_THEME_BASE + "TRAN"]);
    assert(!turtle.includes("http%3A"));
    assert.equal(turtle, create({ ...draft, themes: ["ECON", "TRAN"] }));
    assert.throws(() => create({ ...draft, themes: ["A/>"] }), /Invalid EU data theme/);
  }
  assert.equal(draft.themes[0], DATA_THEME_BASE + "ECON", "Reading a legacy draft must not mutate its stored values");
});
