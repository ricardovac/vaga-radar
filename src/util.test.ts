import assert from "node:assert/strict";
import { test } from "node:test";
import { clip, containsKeyword, decodeXmlEntities, detectLanguage, detectModality, htmlEscape, htmlToText, normalize } from "./util.js";

test("normalize lowercases and strips accents", () => {
  assert.equal(normalize("Programação SÊNIOR"), "programacao senior");
});

test("containsKeyword matches whole tokens only", () => {
  assert.equal(containsKeyword(normalize("vaga golang remoto"), "golang"), true);
  assert.equal(containsKeyword(normalize("we use go daily"), "go"), true);
  // "go" must not match inside "google"
  assert.equal(containsKeyword(normalize("google ads manager"), "go"), false);
  // "java" must not match inside "javascript"
  assert.equal(containsKeyword(normalize("javascript developer"), "java"), false);
});

test("containsKeyword handles dotted/plus keywords", () => {
  assert.equal(containsKeyword(normalize("vue.js senior"), "vue.js"), true);
  assert.equal(containsKeyword(normalize("node.js backend"), "node.js"), true);
});

test("detectModality reads remote/hybrid/onsite", () => {
  assert.equal(detectModality("Vaga 100% Remoto"), "remote");
  assert.equal(detectModality("Trabalho Híbrido em SP"), "hybrid");
  assert.equal(detectModality("Presencial no escritório"), "onsite");
  assert.equal(detectModality("Desenvolvedor React"), "unknown");
});

test("detectLanguage distinguishes pt and en", () => {
  assert.equal(detectLanguage("Vaga para desenvolvedor com experiência"), "pt");
  assert.equal(detectLanguage("We are looking for a developer with experience"), "en");
  assert.equal(detectLanguage("React TypeScript", "pt"), "pt");
});

test("clip collapses whitespace and caps length", () => {
  assert.equal(clip("a\n\n  b   c"), "a b c");
  assert.equal(clip("abcdef", 3), "abc…");
});

test("htmlEscape neutralizes markup", () => {
  assert.equal(htmlEscape('<script>"x"</script>'), "&lt;script&gt;&quot;x&quot;&lt;/script&gt;");
});

test("decodeXmlEntities decodes named and numeric entities", () => {
  assert.equal(decodeXmlEntities("Node &amp; React"), "Node & React");
  assert.equal(decodeXmlEntities("&lt;p&gt;oi&lt;/p&gt;"), "<p>oi</p>");
  assert.equal(decodeXmlEntities("caf&#233; &#x26; ch&#225;"), "café & chá");
});

test("htmlToText flattens entity-encoded markup", () => {
  assert.equal(htmlToText("&lt;p&gt;Go &amp; TS&lt;/p&gt;").replace(/\s+/g, " ").trim(), "Go & TS");
});
