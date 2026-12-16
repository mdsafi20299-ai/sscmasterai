import { describe, expect, it } from "vitest";
import { LiveSpeech, nextSpeechSegment } from "@/lib/speechSegments";

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("live voice reply segments", () => {
  it("speaks the first finished sentence before the answer is complete", () => {
    expect(nextSpeechSegment("পানির সংকেত H2O। এটি দুটি হাই", 0, false)).toEqual({ segment: "পানির সংকেত H2O।", spoken: 16 });
  });
  it("waits while no sentence is finished and never cuts a decimal", () => {
    expect(nextSpeechSegment("পাই-এর মান প্রায় 3.", 0, false)).toBeNull();
    expect(nextSpeechSegment("পাই-এর মান প্রায় 3.14 ধরা", 0, false)).toBeNull();
  });
  it("speaks whatever is left once the answer is final", () => {
    expect(nextSpeechSegment("এক। দুই শেষ", 4, true)).toEqual({ segment: "দুই শেষ", spoken: 11 });
    expect(nextSpeechSegment("এক।", 3, true)).toBeNull();
  });
  it("plays segments in order and settles once after the last one", async () => {
    const spoken: string[] = [];
    const ends: Array<() => void> = [];
    let settled = 0;
    const live = new LiveSpeech((segment, onEnd) => { spoken.push(segment); ends.push(onEnd); }, () => { settled += 1; });
    live.update("প্রথম বাক্যটি এখানে শেষ। দ্বিতীয়");
    expect(spoken).toEqual(["প্রথম বাক্যটি এখানে শেষ।"]);
    live.update("প্রথম বাক্যটি এখানে শেষ। দ্বিতীয় বাক্যটিও শেষ। তৃতীয়");
    expect(spoken).toHaveLength(1); // still playing the first
    live.finish("প্রথম বাক্যটি এখানে শেষ। দ্বিতীয় বাক্যটিও শেষ। তৃতীয় বাক্য");
    ends[0](); await flush();
    expect(spoken[1]).toBe("দ্বিতীয় বাক্যটিও শেষ। তৃতীয় বাক্য");
    expect(settled).toBe(0);
    ends[1](); await flush();
    expect(settled).toBe(1);
  });
  it("stops speaking when interrupted and settles only after the answer ends", async () => {
    const spoken: string[] = [];
    const ends: Array<() => void> = [];
    let settled = 0;
    const live = new LiveSpeech((segment, onEnd) => { spoken.push(segment); ends.push(onEnd); }, () => { settled += 1; });
    live.update("প্রথম বাক্যটি এখানে শেষ। দ্বিতীয় বাক্যটিও শেষ। তৃ");
    live.cancel();
    ends[0](); await flush();
    expect(spoken).toHaveLength(1);
    expect(settled).toBe(0);
    live.finish("প্রথম বাক্যটি এখানে শেষ। দ্বিতীয় বাক্যটিও শেষ। তৃতীয়");
    expect(spoken).toHaveLength(1);
    expect(settled).toBe(1);
  });
});
