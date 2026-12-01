import { isSafePaymentScreenshotPath } from "./payment-screenshot.ts";

Deno.test("payment screenshot signing accepts only owner-prefixed image paths", () => {
  if (!isSafePaymentScreenshotPath("550e8400-e29b-41d4-a716-446655440000/1764560000000.png")) {
    throw new Error("a valid private screenshot path should be accepted");
  }
  for (const path of [
    "550e8400-e29b-41d4-a716-446655440000/1764560000000.svg",
    "550e8400-e29b-41d4-a716-446655440000/subfolder/1764560000000.png",
    "../private/1764560000000.png",
    "not-a-user-id/1764560000000.png",
    null,
  ]) {
    if (isSafePaymentScreenshotPath(path)) throw new Error("an unsafe screenshot path was accepted");
  }
});