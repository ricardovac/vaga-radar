import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { fetchRemoteOk } from "./remoteok.js";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

test("fetchRemoteOk keeps dev roles, drops the legal entry and non-dev roles", async () => {
  const payload = [
    { legal: "By using this API you agree..." },
    {
      id: "1",
      position: "Senior Vue Developer",
      company: "Lemon",
      tags: ["vue", "javascript"],
      url: "https://remoteok.com/remote-jobs/1",
      date: "2026-05-01",
    },
    {
      id: "2",
      position: "Merchandising Representative",
      company: "Celsius",
      tags: ["marketing"],
      url: "https://remoteok.com/remote-jobs/2",
    },
  ];
  globalThis.fetch = (async () =>
    new Response(JSON.stringify(payload), { status: 200 })) as typeof fetch;

  const jobs = await fetchRemoteOk();
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0]!.id, "remoteok:1");
  assert.equal(jobs[0]!.modality, "remote");
  assert.equal(jobs[0]!.title, "Senior Vue Developer");
});

test("fetchRemoteOk returns [] on a non-OK response", async () => {
  globalThis.fetch = (async () => new Response("x", { status: 503 })) as typeof fetch;
  assert.deepEqual(await fetchRemoteOk(), []);
});
