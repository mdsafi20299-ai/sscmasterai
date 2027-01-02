import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import MicrophoneCheck from "@/components/voice/MicrophoneCheck";

const previous = Object.getOwnPropertyDescriptor(navigator, "mediaDevices");
afterEach(() => {
  if (previous) Object.defineProperty(navigator, "mediaDevices", previous);
  else Reflect.deleteProperty(navigator, "mediaDevices");
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
const setMic = (getUserMedia: ReturnType<typeof vi.fn>) => Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia } });

describe("local phone microphone check", () => {
  it("shows measured microphone input without sending audio", async () => {
    const stop = vi.fn();
    const close = vi.fn().mockResolvedValue(undefined);
    const upload = vi.fn();
    vi.stubGlobal("fetch", upload);
    vi.stubGlobal("requestAnimationFrame", vi.fn(() => 1));
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    vi.stubGlobal("AudioContext", class {
      createAnalyser() { return { fftSize: 512, getByteTimeDomainData: (samples: Uint8Array) => samples.fill(192) }; }
      createMediaStreamSource() { return { connect: vi.fn() }; }
      resume() { return Promise.resolve(); }
      close = close;
    });
    setMic(vi.fn().mockResolvedValue({ getTracks: () => [{ stop }] }));
    const { unmount } = render(<MicrophoneCheck />);
    fireEvent.click(screen.getByRole("button", { name: "ফোনের মাইক পরীক্ষা করো" }));
    await waitFor(() => expect(screen.getByRole("progressbar", { name: "মাইকের শব্দের মাত্রা" })).toHaveAttribute("value", "100"));
    expect(upload).not.toHaveBeenCalled();
    unmount();
    expect(stop).toHaveBeenCalledTimes(1);
    expect(close).toHaveBeenCalledTimes(1);
  });
  it("requests permission only on explicit click and releases the microphone on stop", async () => {
    const stop = vi.fn();
    const request = vi.fn().mockResolvedValue({ getTracks: () => [{ stop }] });
    setMic(request);
    render(<MicrophoneCheck />);
    expect(request).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "ফোনের মাইক পরীক্ষা করো" }));
    const button = await screen.findByRole("button", { name: "মাইক পরীক্ষা বন্ধ করো" });
    expect(request).toHaveBeenCalledExactlyOnceWith({ audio: true });
    fireEvent.click(button);
    expect(stop).toHaveBeenCalledTimes(1);
  });
  it("explains denied permission and allows retry", async () => {
    setMic(vi.fn().mockRejectedValue(new DOMException("denied", "NotAllowedError")));
    render(<MicrophoneCheck />);
    fireEvent.click(screen.getByRole("button", { name: "ফোনের মাইক পরীক্ষা করো" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("মাইকের অনুমতি বন্ধ"));
    expect(screen.getByRole("button", { name: "ফোনের মাইক পরীক্ষা করো" })).toBeEnabled();
  });
  it("releases a stream when permission arrives after the screen closes", async () => {
    let resolve!: (stream: unknown) => void;
    const stop = vi.fn();
    setMic(vi.fn(() => new Promise((done) => { resolve = done; })));
    const { unmount } = render(<MicrophoneCheck />);
    fireEvent.click(screen.getByRole("button", { name: "ফোনের মাইক পরীক্ষা করো" }));
    unmount();
    await act(async () => { resolve({ getTracks: () => [{ stop }] }); });
    expect(stop).toHaveBeenCalledTimes(1);
  });
  it("does not compete with an active voice call", () => {
    const request = vi.fn();
    setMic(request);
    render(<MicrophoneCheck disabled />);
    expect(screen.getByRole("button", { name: "ফোনের মাইক পরীক্ষা করো" })).toBeDisabled();
    expect(request).not.toHaveBeenCalled();
  });
});