export type ChatImageCommand = { command: string; label: string; style: string };

export const CHAT_IMAGE_COMMANDS: ChatImageCommand[] = [
  { command: "/image", label: "Image Create — লেখা থেকে নতুন ছবি", style: "" },
  { command: "/handwriting", label: "Handwriting — হাতের লেখার ডিজাইন", style: "neat realistic handwriting on paper" },
  { command: "/logo", label: "Logo Maker — Professional Logo", style: "clean professional vector logo, centered, plain background" },
  { command: "/poster", label: "Poster Maker — Poster ও Banner", style: "eye-catching poster design with bold layout" },
  { command: "/3d", label: "3D Art — 3D Object ও Character", style: "high quality 3D render, soft studio lighting" },
  { command: "/anime", label: "Anime Art — Anime ও Cartoon", style: "anime illustration style, vibrant colors" },
  { command: "/realistic", label: "Realistic Image — বাস্তবধর্মী ছবি", style: "photorealistic, natural lighting, high detail" },
  { command: "/sticker", label: "Sticker Maker — Custom Sticker", style: "die-cut sticker, thick white border, flat colors" },
  { command: "/icon", label: "Icon Maker — App ও Website Icon", style: "modern app icon, rounded square, simple shapes" },
  { command: "/cartoon", label: "Cartoon — মজার কার্টুন", style: "colorful cartoon illustration" },
  { command: "/watercolor", label: "Watercolor — জলরঙের ছবি", style: "soft watercolor painting" },
  { command: "/thumbnail", label: "Thumbnail — YouTube Thumbnail", style: "16:9 youtube thumbnail, bold readable composition" },
];

const IMAGE_NOUN = /ছবি|চবি|ইমেজ|image|picture|photo|drawing/iu;
const IMAGE_ACTION = /বানাও|বানিয়ে|তৈরি কর|আঁকো|একে দাও|create|generate|make|draw/iu;
const LEADING_IMAGE_REQUEST = /^(create|generate|make|draw)\s+(an?\s+)?(image|picture|photo)/iu;

/** Returns the image prompt when the text asks for a new image, otherwise null. */
export const resolveChatImageRequest = (value: string): string | null => {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const separator = trimmed.search(/\s/u);
  const name = (separator < 0 ? trimmed : trimmed.slice(0, separator)).toLocaleLowerCase("en-US");
  const command = CHAT_IMAGE_COMMANDS.find((item) => item.command === name);
  if (command) {
    const details = separator < 0 ? "" : trimmed.slice(separator).trim();
    if (!details) return null;
    return command.style ? `${details}. Style: ${command.style}` : details;
  }
  if (trimmed.startsWith("/")) return null;
  const noun = IMAGE_NOUN.exec(trimmed);
  const intent = (noun !== null && IMAGE_ACTION.test(trimmed.slice(noun.index + noun[0].length))) || LEADING_IMAGE_REQUEST.test(trimmed);
  return intent ? trimmed : null;
};
