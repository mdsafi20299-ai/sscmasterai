import { describe, expect, it } from 'vitest';
import { shouldPersistGeneratedImage } from '@/lib/imageStore';
import { imageFilename } from '@/lib/imageDownload';
describe('generated image privacy and filenames', () => {
  it('automatically stores normal-mode generated images', () => expect(shouldPersistGeneratedImage('normal')).toBe(true));
  it('does not automatically store Temporary images', () => expect(shouldPersistGeneratedImage('temporary')).toBe(false));
  it('does not automatically store Incognito images', () => expect(shouldPersistGeneratedImage('incognito')).toBe(false));
  it('uses a PNG filename without folder traversal', () => expect(imageFilename('../image/123')).toBe('ssc-ai-image123.png'));
});