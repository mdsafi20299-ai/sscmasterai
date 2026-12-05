# Feature rules

- Keep generated-image downloads in the shared helper and private collection access in the image store module; Android Gallery writes use the native MediaStore plugin, while browsers report only download initiation.
- Persist generated images only with owner-bound server-signed receipts and stable request IDs; this separates save retries from billed inference and preserves privacy modes.