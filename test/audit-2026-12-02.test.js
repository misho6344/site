const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");

// Regression tests for the findings in the 2026-12-02 NoAdFrame technical audit.

test("F-01: related movies is called from real JavaScript, not inside the detail page template text", () => {
  const app = read("public/app.js");
  const templateStart = app.indexOf("view.innerHTML = `");
  const templateEnd = app.indexOf("</section>`;", templateStart);
  const callIndex = app.indexOf("void renderRelatedMovies(m);");
  assert.ok(templateStart > 0 && templateEnd > templateStart);
  assert.equal(app.split("void renderRelatedMovies(m);").length - 1, 1);
  assert.ok(callIndex > templateEnd, "renderRelatedMovies(m) must run after the template literal closes");
  assert.ok(!app.includes("void renderRelatedMovies(m);\n      <section"));
});

test("F-01: related movies has a timeout and visible empty/error states", () => {
  const app = read("public/app.js");
  assert.ok(app.includes("Promise.race([relatedCatalogPromise, timeout])"));
  assert.ok(app.includes("No related movies found."));
  assert.ok(app.includes("Related movies are unavailable right now."));
});

test("F-02: assistant failures return a friendly message and do not expose provider or configuration details", () => {
  const source = read("server.js");
  const start = source.indexOf('app.post("/api/assistant"');
  const end = source.indexOf('app.post("/api/copyright/report"');
  const handler = source.slice(start, end);
  assert.ok(handler.includes("AI_UNAVAILABLE_MESSAGE"));
  assert.ok(!handler.includes("Add GEMINI_API_KEY"));
  assert.ok(!handler.includes("API key ან"));
  assert.ok(!/httpError\(50[02],\s*"Gemini/.test(handler));
});

test("F-02: assistant request limit and input length limit remain in place", () => {
  const source = read("server.js");
  assert.ok(source.includes('const assistantLimiter = limiter("assistant"'));
  assert.ok(source.includes('text(req.body?.message, 1500)'));
});

test("S-04: exactly one public /api/health route exists and it returns only a liveness status", () => {
  const source = read("server.js");
  assert.equal(source.split('app.get("/api/health"').length - 1, 1);
  const start = source.indexOf('app.get("/api/health"');
  const route = source.slice(start, start + 160);
  assert.ok(route.includes('res.json({ status: "ok" })'));
  assert.ok(!route.includes("databaseMode"));
  assert.ok(!route.includes("backupConfigured"));
});

test("S-05: public movie responses no longer include the duplicate source_url field", () => {
  const source = read("server.js");
  assert.ok(!source.includes("source_url"));
  assert.ok(source.includes("has_video_source"));
});

test("S-01/S-03: clickjacking and Permissions-Policy headers are set", () => {
  const source = read("server.js");
  assert.ok(source.includes("\"frame-ancestors 'none'\""));
  assert.ok(source.includes('"X-Frame-Options": "DENY"'));
  assert.ok(source.includes('"Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()"'));
});

test("S-02: production redirects plain HTTP to HTTPS and sends HSTS on HTTPS responses only", () => {
  const source = read("server.js");
  assert.ok(source.includes('res.redirect(308, "https://" + req.get("host") + req.originalUrl)'));
  assert.ok(source.includes('"Strict-Transport-Security", "max-age=31536000; includeSubDomains"'));
  assert.ok(source.includes("req.secure"));
});

test("S-07: unknown routes get a generic 404 and API errors include a request ID", () => {
  const source = read("server.js");
  assert.ok(source.includes('app.use((req, res) => {'));
  assert.ok(source.includes('res.status(404).json({ error: "Not found." })'));
  assert.ok(source.includes("requestId"));
  assert.ok(!source.includes("could not complete the request"));
});

test("U-02: /movies#/movies is normalised to the clean path", () => {
  const app = read("public/app.js");
  assert.ok(app.includes('location.pathname==="/"+parts[0]'));
});

test("U-01: titles without a playable source show a coming-soon state instead of a play button", () => {
  const app = read("public/app.js");
  assert.ok(app.includes("const playable = Boolean(safeUrl(m.video_url));"));
  assert.ok(app.includes("Coming soon — video not available yet."));
  assert.ok(app.includes("if (playable) {"));
});

test("U-03: /favicon.ico is served", () => {
  const source = read("server.js");
  assert.ok(source.includes('app.get("/favicon.ico"'));
});
