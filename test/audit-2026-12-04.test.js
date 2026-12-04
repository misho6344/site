const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { toPublicMovie } = require("../lib/public-movie");

const root = path.join(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");

// Regression tests for the 2026-12-04 E2E / safe penetration assessment of the public site.
// Findings covered: V-01 (slow large video start), V-03 / S-02 (raw source URL in public
// catalogue responses), F-01 (API total vs. rendered catalogue). The Ask AI findings (S-01) are out of scope here.

test("V-03/S-02: public movie DTO drops the raw source URL but keeps playability", () => {
  const withSource = toPublicMovie({ id: 22, title_en: "Emily", video_url: "https://archive.org/details/x", video_type: "movie" });
  assert.equal(withSource.video_url, undefined);
  assert.equal(withSource.has_video_source, 1);
  assert.equal(withSource.video_type, "movie");

  const withoutSource = toPublicMovie({ id: 6, title_en: "Metropolis", video_url: null });
  assert.equal(withoutSource.video_url, undefined);
  assert.equal(withoutSource.has_video_source, 0);

  const blank = toPublicMovie({ id: 7, video_url: "   " });
  assert.equal(blank.has_video_source, 0);
});

test("V-03/S-02: the DTO is idempotent, so a second pass keeps has_video_source", () => {
  const once = toPublicMovie({ id: 1, video_url: "https://example.com/a.mp4" });
  const twice = toPublicMovie(once);
  assert.deepEqual(twice, once);
  assert.equal(twice.has_video_source, 1);
});

test("V-03/S-02: server strips video_url from every public movie path", () => {
  const server = read("server.js");
  // Every list/detail/homepage path goes through suppressRetiredVideos, which now returns public DTOs.
  assert.ok(server.includes("return toPublicMovie(row);"));
  assert.ok(server.includes("return curated.length?curated:suppressRetiredVideos(defaultRows);"));
  assert.ok(!server.includes("curated.length?curated:defaultRows;"));
  // Banners are built from raw rows, so they must be converted too.
  assert.ok(server.includes("return {...toPublicMovie(row),id:Number(row.movie_id)"));
});

test("V-03/S-02: the raw source is returned only by the rate-limited per-title endpoint", () => {
  const server = read("server.js");
  const start = server.indexOf('app.get("/api/movies/:id/source"');
  assert.ok(start > 0, "per-title source route must exist");
  const route = server.slice(start, start + 700);
  assert.ok(route.includes("movieSourceLimiter"));
  assert.ok(route.includes('res.set("Cache-Control", "no-store")'));
  assert.ok(route.includes("video_url: videoUrl"));
  assert.ok(server.includes('limiter("movie-source"'));
});

test("V-03/S-02: the frontend fetches the source only when a title is played", () => {
  const app = read("public/app.js");
  assert.ok(app.includes("function ensureMovieSource(movie)"));
  assert.ok(app.includes("`/api/movies/${key}/source`"));
  assert.ok(app.includes("function hasPlayableSource(m)"));
  // Lists and cards must not depend on the raw URL any more.
  assert.ok(!app.includes("const hasVideo = !!safeUrl(m.video_url);"));
  assert.ok(!app.includes("!!safeUrl(movie.video_url)]));"));
  assert.ok(!app.includes("warmArchiveVideoSources"));
});

test("V-01: a slow-loading video shows a loading notice instead of a blank frame", () => {
  const app = read("public/app.js");
  assert.ok(app.includes("function watchVideoLoading(box, video)"));
  assert.ok(app.includes("watchVideoLoading(box, video);"));
  assert.ok(app.includes('note.className = "player-slow-note";'));
  assert.ok(read("public/styles.css").includes(".player-slow-note{"));
});

test("F-01: the catalogue checks API total against rendered cards and reports a mismatch", () => {
  const app = read("public/app.js");
  assert.ok(app.includes("function checkCatalogueConsistency(data)"));
  assert.ok(app.includes("checkCatalogueConsistency(data);"));
  assert.ok(app.includes('reportBrowserError("catalogue-mismatch"'));
  assert.ok(app.includes('querySelectorAll(".card").length'));
});

test("F-01: the server-rendered /movies page is not cached for an hour", () => {
  const server = read("server.js");
  const start = server.indexOf('app.get("/movies", wrap(');
  assert.ok(start > 0, "/movies SEO route must exist");
  const route = server.slice(start, server.indexOf("\n}));", start));
  assert.ok(route.includes('res.set("Cache-Control", "public, max-age=60, stale-while-revalidate=300");'));
  assert.ok(!route.includes("max-age=300, stale-while-revalidate=3600"));
});
