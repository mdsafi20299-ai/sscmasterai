import { createPrivatePaymentScreenshotResponse, isSafePaymentScreenshotPath } from "./payment-screenshot.ts";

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

Deno.test("payment screenshots are returned without reusable links or browser caching", () => {
  const path = "550e8400-e29b-41d4-a716-446655440000/1764560000000.png";
  const response = createPrivatePaymentScreenshotResponse(new Blob(["image-bytes"]), path);
  if (!response) throw new Error("A valid screenshot should produce a protected image response.");
  if (response.headers.get("Content-Type") !== "application/octet-stream") throw new Error("The response must be binary, not a signed link.");
  if (response.headers.get("Cache-Control") !== "private, no-store, max-age=0") throw new Error("Payment evidence must not be cached.");
  if (response.headers.get("X-Payment-Screenshot-Content-Type") !== "image/png") throw new Error("The approved image format must be preserved for display.");
  if (response.headers.has("Location")) throw new Error("The response must not redirect to a reusable storage link.");
});