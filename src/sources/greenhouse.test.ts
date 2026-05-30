import assert from "node:assert/strict";
import { test } from "node:test";
import { mapGreenhouseJob } from "./greenhouse.js";

test("mapGreenhouseJob maps fields, flattens entity-encoded HTML content", () => {
  const job = mapGreenhouseJob("acme", {
    id: 8503792002,
    title: "Software Engineer, Backend",
    absolute_url: "https://job-boards.greenhouse.io/acme/jobs/8503792002",
    location: { name: "Remote - Brazil" },
    content: "&lt;p&gt;Work with &lt;strong&gt;Go&lt;/strong&gt; and TypeScript.&lt;/p&gt;",
    updated_at: "2026-05-01T00:00:00Z",
  })!;
  assert.equal(job.id, "greenhouse:acme:8503792002");
  assert.equal(job.modality, "remote");
  assert.ok(job.text.includes("Go"));
  assert.ok(!job.text.includes("<")); // tags stripped, entities decoded
});

test("mapGreenhouseJob returns null without an id", () => {
  assert.equal(mapGreenhouseJob("acme", { title: "no id" }), null);
});
