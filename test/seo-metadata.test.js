const test = require("node:test");
const assert = require("node:assert/strict");
const { buildMetaDescription, buildMovieSeoTitle } = require("../lib/seo");

test("movie meta descriptions stay within the target length", () => {
  const description = buildMetaDescription(
    "The Stranger — A quiet drifter arrives in a remote town. He becomes involved in a mystery that changes the lives of its residents. Drama · Thriller — NoAdFrame",
    "The Stranger — ფილმის აღწერა NoAdFrame-ზე."
  );
  assert.ok(description.length <= 155);
  assert.match(description, /[.!?…]$/);
});

test("long meta descriptions stop at a complete sentence when possible", () => {
  const description = buildMetaDescription(
    "The first sentence explains the central story and gives useful context for viewers. The second sentence adds details that should not be cut in the middle of a thought. Extra words follow."
  );
  assert.equal(description, "The first sentence explains the central story and gives useful context for viewers.");
});

test("long meta descriptions never cut a word in half", () => {
  const description = buildMetaDescription("A".repeat(70) + " " + "unusuallylongword".repeat(10));
  assert.ok(description.length <= 155);
  assert.match(description, /\\.$/);
  assert.ok(!description.endsWith("unusuallylongwo."));
});

test("empty descriptions use the supplied fallback", () => {
  assert.equal(buildMetaDescription("", "ფილმის აღწერა NoAdFrame-ზე."), "ფილმის აღწერა NoAdFrame-ზე.");
});

test("movie SEO titles use one primary title, year and brand", () => {
  assert.equal(
    buildMovieSeoTitle({ title_en: "Attack on Titan: The Last Attack", title_ka: "ტიტანებზე შეტევა", release_year: 2024 }),
    "Attack on Titan: The Last Attack (2024) | NoAdFrame"
  );
  assert.equal(buildMovieSeoTitle({ title_ka: "მეტროპოლისი" }), "მეტროპოლისი | NoAdFrame");
});
