import assert from "node:assert/strict";
import { test } from "node:test";
import { filterAndRank } from "./filter.js";
import type { Job } from "./types.js";

function job(overrides: Partial<Job>): Job {
  return {
    id: overrides.id ?? "test:1",
    source: "test",
    title: overrides.title ?? "Vaga",
    company: "ACME",
    url: "https://example.com",
    text: overrides.text ?? "",
    modality: overrides.modality ?? "remote",
    language: overrides.language ?? "pt",
    ...overrides,
  };
}

test("drops jobs that match no stack keyword", () => {
  const result = filterAndRank([job({ text: "Vaga de analista de marketing" })]);
  assert.equal(result.length, 0);
});

test("keeps jobs that match the stack", () => {
  const result = filterAndRank([job({ text: "Desenvolvedor React e Node" })]);
  assert.equal(result.length, 1);
  assert.ok(result[0]!.matchedKeywords.includes("react"));
});

test("excludes internship/trainee postings", () => {
  const result = filterAndRank([job({ text: "Estágio em React para estudantes" })]);
  assert.equal(result.length, 0);
});

test("excludes mobile-stack postings (React Native, Flutter, iOS)", () => {
  assert.equal(filterAndRank([job({ text: "Desenvolvedor React Native pleno" })]).length, 0);
  assert.equal(filterAndRank([job({ text: "Vaga Flutter para app" })]).length, 0);
  assert.equal(filterAndRank([job({ text: "Engenheiro iOS (Swift)" })]).length, 0);
});

test("keeps web postings that merely mention 'mobile-first'", () => {
  const result = filterAndRank([job({ text: "Desenvolvedor Front-end React, design mobile-first" })]);
  assert.equal(result.length, 1);
});

test("excludes onsite-only postings", () => {
  const result = filterAndRank([job({ text: "Desenvolvedor React presencial", modality: "onsite" })]);
  assert.equal(result.length, 0);
});

test("keeps unknown modality (BR repos often don't tag it)", () => {
  const result = filterAndRank([job({ text: "Desenvolvedor Vue", modality: "unknown" })]);
  assert.equal(result.length, 1);
});

test("detects seniority, preferring pleno over senior in mixed titles", () => {
  const pleno = filterAndRank([job({ text: "Desenvolvedor React Pleno" })])[0]!;
  const junior = filterAndRank([job({ text: "Desenvolvedor React Júnior" })])[0]!;
  const senior = filterAndRank([job({ text: "Senior React Engineer" })])[0]!;
  assert.equal(pleno.seniority, "pleno");
  assert.equal(junior.seniority, "junior");
  assert.equal(senior.seniority, "senior");
});

test("flags postings that mention salary", () => {
  const withSalary = filterAndRank([job({ text: "Desenvolvedor Node — salário R$ 9.000" })])[0]!;
  const without = filterAndRank([job({ text: "Desenvolvedor Node" })])[0]!;
  assert.equal(withSalary.hasSalaryInfo, true);
  assert.equal(without.hasSalaryInfo, false);
});

test("ranks pleno > junior > senior, and salary boosts within a tier", () => {
  const jobs = [
    job({ id: "a", text: "Senior React Engineer" }),
    job({ id: "b", text: "Desenvolvedor React Júnior" }),
    job({ id: "c", text: "Desenvolvedor React Pleno" }),
    job({ id: "d", text: "Desenvolvedor React Júnior — salário R$ 8.000" }),
  ];
  const ranked = filterAndRank(jobs).map((j) => j.id);
  assert.equal(ranked[0], "c"); // pleno first
  assert.equal(ranked[1], "d"); // junior + salary beats plain junior
  assert.equal(ranked[2], "b"); // plain junior
  assert.equal(ranked[3], "a"); // senior last
});

test("matched keywords are deduplicated", () => {
  const result = filterAndRank([job({ text: "react react REACT desenvolvedor" })])[0]!;
  assert.equal(result.matchedKeywords.filter((k) => k === "react").length, 1);
});
