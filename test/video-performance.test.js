const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");

test("Archive.org selection prioritizes Georgian audio, then browser-optimized derivatives", () => {
  const server = read("server.js");
  assert.ok(server.includes("value += 3000"), "Georgian audio must remain the strongest preference");
  assert.ok(server.includes("value += 1400"), "Archive.org .ia.mp4 derivatives must outrank raw source files");
  assert.ok(server.includes("value += 1100"), "512kb browser derivatives must be preferred over large originals");
  assert.ok(server.includes("value += 650"), "H.264 compatibility remains a positive signal");
  assert.ok(server.includes("Math.min(5, Math.log10(Number(file.size) + 1))"),
    "file size must only have a small tie-breaker influence");
});

test("The player gives the selected media request high network priority", () => {
  const app = read("public/app.js");
  assert.ok(app.includes('preload="${preload}" fetchpriority="high"'),
    "the video element should request high fetch priority");
  assert.ok(app.includes('const preload = userInitiated ? "auto" : "metadata";'),
    "full preloading should only start after an explicit play request");
});
