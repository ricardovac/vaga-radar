import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { extractCompany, fetchGithubVagas } from "./github.js";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

test("extractCompany strips tags and trailing role text", () => {
  assert.equal(extractCompany("[REMOTO] Acme | Desenvolvedor React"), "Acme");
  assert.equal(extractCompany("[Híbrido] Foo Bar - Backend Node"), "Foo Bar");
});

test("fetchGithubVagas maps issues and skips pull requests", async () => {
  const issues = [
    {
      number: 10,
      title: "[REMOTO] Acme | Desenvolvedor React Pleno",
      body: "Stack: React, TypeScript. Remoto.",
      html_url: "https://github.com/x/vagas/issues/10",
      created_at: "2026-05-01T00:00:00Z",
    },
    {
      number: 11,
      title: "PR que não é vaga",
      body: "",
      html_url: "https://github.com/x/vagas/issues/11",
      created_at: "2026-05-01T00:00:00Z",
      pull_request: { url: "..." },
    },
  ];
  globalThis.fetch = (async () =>
    new Response(JSON.stringify(issues), { status: 200 })) as typeof fetch;

  const jobs = await fetchGithubVagas();
  // 3 repos are queried with the same mock → 3 valid issues, PRs excluded.
  assert.ok(jobs.length >= 1);
  const first = jobs[0]!;
  assert.match(first.id, /^github:.+#10$/);
  assert.equal(first.company, "Acme");
  assert.equal(first.modality, "remote");
  assert.ok(jobs.every((j) => !j.title.includes("PR que não é vaga")));
});

test("fetchGithubVagas tolerates a non-OK response", async () => {
  globalThis.fetch = (async () => new Response("nope", { status: 500 })) as typeof fetch;
  const jobs = await fetchGithubVagas();
  assert.deepEqual(jobs, []);
});
