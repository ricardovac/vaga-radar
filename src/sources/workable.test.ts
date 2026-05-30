import assert from "node:assert/strict";
import { test } from "node:test";
import { mapWorkableJob } from "./workable.js";

test("mapWorkableJob maps fields, prefers shortcode and honors telecommuting", () => {
  const job = mapWorkableJob("acme", "ACME", {
    shortcode: "ABC123",
    title: "Frontend Engineer",
    url: "https://acme.workable.com/j/ABC123",
    telecommuting: true,
    city: "Remote",
    description: "<p>Vue, TypeScript</p>",
    created_at: "2026-05-12",
  })!;
  assert.equal(job.id, "workable:acme:ABC123");
  assert.equal(job.company, "ACME");
  assert.equal(job.modality, "remote");
  assert.ok(job.text.includes("Vue"));
});

test("mapWorkableJob returns null without an id/shortcode", () => {
  assert.equal(mapWorkableJob("acme", "ACME", { title: "no id" }), null);
});
