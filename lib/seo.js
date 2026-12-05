"use strict";

function buildMetaDescription(value, fallback = "", maxLength = 155) {
  const limit = Math.max(40, Number(maxLength) || 155);
  const normalize = input => String(input || "").replace(/\s+/g, " ").trim();
  const source = normalize(value) || normalize(fallback);
  if (!source) return "";
  if (source.length <= limit) return source;

  const prefix = source.slice(0, limit);
  const sentenceEnds = [...prefix.matchAll(/[.!?…](?=\s|$)/g)];
  const completeSentence = sentenceEnds
    .map(match => match.index + match[0].length)
    .filter(end => end >= Math.min(70, Math.floor(limit * 0.45)))
    .pop();

  if (completeSentence) return prefix.slice(0, completeSentence).trim();

  const boundary = prefix.lastIndexOf(" ");
  const safeEnd = boundary > 0 ? boundary : limit - 1;
  return prefix.slice(0, safeEnd).trim().replace(/[,:;—-]+$/, "").trim() + ".";
}

function buildMovieSeoTitle(movie = {}) {
  const name = String(movie.title_en || movie.title_ka || "ფილმი").replace(/\s+/g, " ").trim();
  const year = movie.release_year ? " (" + String(movie.release_year).trim() + ")" : "";
  return name + year + " | NoAdFrame";
}

module.exports = { buildMetaDescription, buildMovieSeoTitle };
