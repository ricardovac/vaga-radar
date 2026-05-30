import assert from "node:assert/strict";
import { test } from "node:test";
import { mapGupyJob } from "./gupy.js";

test("mapGupyJob maps fields and prefixes the id", () => {
  const job = mapGupyJob({
    id: 9186882,
    name: "Desenvolvedor Fullstack (Node/React)",
    careerPageName: "FCamara",
    jobUrl: "https://fcamara.gupy.io/job/abc",
    workplaceType: "remote",
    isRemoteWork: true,
    publishedDate: "2026-05-01T00:00:00Z",
  });
  assert.ok(job);
  assert.equal(job!.id, "gupy:9186882");
  assert.equal(job!.company, "FCamara");
  assert.equal(job!.modality, "remote");
  assert.equal(job!.language, "pt");
});

test("mapGupyJob infers modality from workplaceType and Portuguese values", () => {
  assert.equal(mapGupyJob({ id: 1, workplaceType: "hybrid" })!.modality, "hybrid");
  assert.equal(mapGupyJob({ id: 2, workplaceType: "presencial" })!.modality, "onsite");
  assert.equal(mapGupyJob({ id: 3, workplaceType: "remoto" })!.modality, "remote");
});

test("mapGupyJob returns null without an id", () => {
  assert.equal(mapGupyJob({ name: "sem id" }), null);
});

test("mapGupyJob falls back to a portal URL when jobUrl is missing", () => {
  const job = mapGupyJob({ id: 5, name: "Dev" });
  assert.equal(job!.url, "https://portal.gupy.io");
});
