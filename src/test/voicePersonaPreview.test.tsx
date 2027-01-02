import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
vi.mock("@/components/CloudVoiceOrb", () => ({ default: () => null }));
import VoicePersonaPreview from "@/components/VoicePersonaPreview";
describe("explicit voice selection consent", () => {
  it.each(["cat", "prova", "mera", "jackson", "zero"] as const)("tests only the explicitly requested %s voice", (id) => {
    const testVoice = vi.fn();
    render(<VoicePersonaPreview personaId={id} language="bn-BD" onSelect={vi.fn()} onTestVoice={testVoice} onClose={vi.fn()} />);
    expect(testVoice).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /কণ্ঠ পরীক্ষা করো$/ }));
    expect(testVoice).toHaveBeenCalledExactlyOnceWith(id);
  });
  it("never speaks on preview opening or silent selection", () => {
    const select=vi.fn(), testVoice=vi.fn();
    render(<VoicePersonaPreview personaId="cat" language="bn-BD" onSelect={select} onTestVoice={testVoice} onClose={vi.fn()} />);
    expect(testVoice).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button",{name:/^Select$/}));
    expect(select).toHaveBeenCalledWith("cat",false);
    expect(testVoice).not.toHaveBeenCalled();
  });
  it("passes explicit consent only after the learner opts into the introduction", () => {
    const select=vi.fn();
    render(<VoicePersonaPreview personaId="prova" language="bn-BD" onSelect={select} onTestVoice={vi.fn()} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button",{name:/^Select$/}));
    expect(select).toHaveBeenCalledWith("prova",true);
  });
});
