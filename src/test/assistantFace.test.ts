import { describe, expect, it } from "vitest";
import { questionExpression, selectDeviceVoice, shouldRestartListening } from "@/lib/assistantFace";

describe("Assistant voice session rules", () => {
  it("restarts listening after silence or a completed answer until stopped", () => {
    expect(shouldRestartListening(true, false)).toBe(true);
    expect(shouldRestartListening(false, false)).toBe(false);
  });
  it("waits during its own answer instead of transcribing itself", () => {
    expect(shouldRestartListening(true, true)).toBe(false);
  });
  it("selects distinct Bengali Male and Female device voices", () => {
    const voices = [{ name: "Bangla Female", lang: "bn-BD" }, { name: "Bangla Male", lang: "bn-IN" }, { name: "English Male", lang: "en-US" }];
    expect(selectDeviceVoice(voices, "bn-BD", "male")?.name).toBe("Bangla Male");
    expect(selectDeviceVoice(voices, "bn-BD", "female")?.name).toBe("Bangla Female");
    expect(selectDeviceVoice([voices[0]], "bn-BD", "male")?.name).toBe("Bangla Female");
    const vendorVoices = [{ name: "Google বাংলা", lang: "bn-BD" }];
    expect(selectDeviceVoice(vendorVoices, "bn-BD", "male")?.name).toBe("Google বাংলা");
  });
});

describe("Question-driven assistant expressions", () => {
  it("shows anger when asked for an angry face", () => expect(questionExpression("রাগি Face দেখাও")).toBe("angry"));
  it("shows the cute face for everyday questions", () => expect(questionExpression("তুমি কেমন আছো?")).toBe("cute"));
  it("shows sadness, joy and surprise for corresponding questions", () => {
    expect(questionExpression("মন খারাপ")).toBe("sad");
    expect(questionExpression("একটা জোক বলো")).toBe("happy");
    expect(questionExpression("অবাক মুখ দেখাও")).toBe("surprised");
  });
});