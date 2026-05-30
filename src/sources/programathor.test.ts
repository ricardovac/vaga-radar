import assert from "node:assert/strict";
import { test } from "node:test";
import { parseProgramathorRss } from "./programathor.js";

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
  <title>ProgramaThor</title>
  <item>
    <title>Vaga: Desenvolvedor(a) Back-End Node &amp; React #Pleno #Back-End</title>
    <description>Empresa de pagamentos. Stack: Node, React, PostgreSQL. Remoto.</description>
    <pubDate>Thu, 28 May 2026 10:32:34 -0300</pubDate>
    <link>http://programathor.com.br/jobs/33540-desenvolvedor-back-end?utm_source=rss</link>
  </item>
  <item>
    <title>Vaga: estágio em design</title>
    <description>sem link válido</description>
    <link>http://programathor.com.br/empresas/algo</link>
  </item>
</channel></rss>`;

test("parseProgramathorRss maps items, strips 'Vaga:' and decodes entities", () => {
  const jobs = parseProgramathorRss(xml);
  assert.equal(jobs.length, 1); // second item has no /jobs/<id> link
  const job = jobs[0]!;
  assert.equal(job.id, "programathor:33540");
  assert.equal(job.source, "programathor");
  assert.equal(job.title, "Desenvolvedor(a) Back-End Node & React #Pleno #Back-End");
  assert.equal(job.modality, "remote");
  assert.equal(job.language, "pt");
  assert.ok(job.text.includes("#Back-End")); // hashtags kept for stack matching
});

test("parseProgramathorRss returns [] for a feed with no items", () => {
  assert.deepEqual(parseProgramathorRss("<rss><channel></channel></rss>"), []);
});
