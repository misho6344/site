"use strict";

/*
 * Public catalogue DTO helper.
 *
 * Catalogue, detail, homepage and banner responses must not hand out the raw
 * source URL of every title in one bulk request. They only report whether a
 * playable source exists (`has_video_source`). The URL itself is served by
 * GET /api/movies/:id/source, which is rate limited and used only when a viewer
 * asks to play a specific title.
 *
 * The function is idempotent: once `video_url` has been removed, a second pass
 * leaves the already-computed `has_video_source` value untouched.
 */
function toPublicMovie(row) {
  if (!row || typeof row !== "object" || !("video_url" in row)) return row;
  const { video_url: videoUrl, ...rest } = row;
  const hasSource = Boolean(videoUrl && String(videoUrl).trim());
  return { ...rest, has_video_source: hasSource ? 1 : 0 };
}

module.exports = { toPublicMovie };
