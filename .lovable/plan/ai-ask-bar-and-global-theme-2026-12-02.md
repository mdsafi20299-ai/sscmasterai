# AI Ask Bar and Global Theme

## What will change
- Keep only the (+) tools button, message field, voice input, and send button visible in the AI Ask Bar.
- Move file/image/camera uploads, PDF/text attachments, Web Search, model selection, thinking/code modes, and multi-model comparison into a categorized (+) menu; selected attachments can be removed before sending.
- Put the working theme toggle and composer controls in the three-line AI Chat menu. Dark mode is the first-run default; only the user's explicit Light Mode choice enables light mode, and the choice persists across screens and app restarts.
- Preserve existing chat behavior and verify on phone and desktop.

## Technical details
- Centralize color-mode reading, applying, and saving so app startup, the home menu, profile settings, and AI Chat share one global preference.
- Parse text-based PDFs in the browser and send extracted text through the existing authenticated chat flow; scanned PDFs will need OCR and will be identified as unsupported rather than sent as unreadable binary data.
- Add focused tests for the dark default and saved preference, run relevant chat tests, and exercise the menu and persistence in the preview.