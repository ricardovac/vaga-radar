import assert from "node:assert/strict";
import { test } from "node:test";
import { mapLeverPosting } from "./lever.js";

test("mapLeverPosting maps fields, namespaces id and reads workplaceType", () => {
  const job = mapLeverPosting("acme", {
    id: "abc-123",
    text: "Backend Engineer (Node)",
    hostedUrl: "https://jobs.lever.co/acme/abc-123",
    workplaceType: "remote",
    categories: { location: "Brazil" },
    descriptionPlain: "Node, TypeScript, PostgreSQL.",
    createdAt: 1748000000000,
  })!;
  assert.equal(job.id, "lever:acme:abc-123");
  assert.equal(job.source, "lever/acme");
  assert.equal(job.title, "Backend Engineer (Node)");
  assert.equal(job.modality, "remote");
  assert.ok(job.postedAt?.startsWith("2025-")); // createdAt ms -> ISO
});

test("mapLeverPosting infers onsite from workplaceType and returns null without id", () => {
  assert.equal(mapLeverPosting("acme", { id: "x", workplaceType: "on-site", text: "Dev" })!.modality, "onsite");
  assert.equal(mapLeverPosting("acme", { text: "no id" }), null);
});
