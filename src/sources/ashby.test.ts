import assert from "node:assert/strict";
import { test } from "node:test";
import { mapAshbyJob } from "./ashby.js";

test("mapAshbyJob maps fields, namespaces id and honors isRemote", () => {
  const job = mapAshbyJob("acme", {
    id: "8fb1615c",
    title: "Fullstack Engineer",
    location: "São Paulo",
    isRemote: true,
    descriptionPlain: "React, Node, GraphQL.",
    jobUrl: "https://jobs.ashbyhq.com/acme/8fb1615c",
    publishedAt: "2026-05-10T00:00:00Z",
  })!;
  assert.equal(job.id, "ashby:acme:8fb1615c");
  assert.equal(job.source, "ashby/acme");
  assert.equal(job.modality, "remote");
  assert.equal(job.postedAt, "2026-05-10T00:00:00Z");
});

test("mapAshbyJob falls back to location-based modality and returns null without id", () => {
  assert.equal(mapAshbyJob("acme", { id: "1", title: "Dev", location: "Remoto" })!.modality, "remote");
  assert.equal(mapAshbyJob("acme", { title: "no id" }), null);
});
