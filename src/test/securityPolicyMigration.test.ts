import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const migration = readFileSync(
  "drizzle/migrations/0018_scope_music_and_reels_reads.sql",
  "utf8",
);

describe("selected security policy migration", () => {
  it("limits learner music metadata to active songs", () => {
    expect(migration).toContain("s.album_id = music_albums.id");
    expect(migration).toContain("s.singer_id = music_singers.id");
    expect(migration.match(/s\.is_active = true/g)).toHaveLength(2);
  });

  it("limits Reels follow rows to either person in the relationship", () => {
    expect(migration).toContain("follower_id = auth.uid()");
    expect(migration).toContain("followed_id = auth.uid()");
    expect(migration).not.toMatch(/USING\s*\(true\)/i);
  });
});