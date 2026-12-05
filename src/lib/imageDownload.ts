import { Capacitor, registerPlugin } from '@capacitor/core';

const GallerySaver = registerPlugin<{ saveImage(options: { base64: string; filename: string }): Promise<{ uri: string }> }>('GallerySaver');
export const imageFilename = (id: string) => `ssc-ai-${id.replace(/[^a-zA-Z0-9-]/g, '').slice(0, 64) || Date.now()}.png`;

export async function downloadGeneratedImage(source: string, id: string): Promise<'gallery' | 'download'> {
  const response = await fetch(source);
  if (!response.ok) throw new Error('ছবিটি আনা যায়নি; আবার চেষ্টা করো।');
  const blob = await response.blob();
  if (blob.type !== 'image/png' || blob.size > 20 * 1024 * 1024 || blob.size === 0) throw new Error('ছবির ফাইলটি সঠিক নয়।');
  const filename = imageFilename(id);
  if (Capacitor.getPlatform() === 'android') {
    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result.split(',')[1] ?? '') : reject(new Error('ফাইল পড়া যায়নি।'));
      reader.onerror = () => reject(new Error('ফাইল পড়া যায়নি।'));
      reader.readAsDataURL(blob);
    });
    const saved = await GallerySaver.saveImage({ base64, filename });
    if (!saved.uri) throw new Error('ছবি সংরক্ষণ নিশ্চিত করা যায়নি।');
    return 'gallery';
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url; link.download = filename;
  document.body.appendChild(link); link.click(); link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
  return 'download';
}