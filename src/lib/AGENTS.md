# Feature rules

- Keep generated-image downloads in the shared helper and private collection access in the image store module; Android Gallery writes use the native MediaStore plugin, while browsers report only download initiation.
- Persist generated images only with owner-bound server-signed receipts and stable request IDs; this separates save retries from billed inference and preserves privacy modes.
- Keep banner wraparound and explicit single/all-model routing in pure helpers so the user-selected sequence and execution choice are testable.- Keep orb/voice motion and restart rules in pure, testable helpers.
