import sharp from 'sharp';

/**
 * Compress a base64 image: resize to maxWidth, convert to JPEG.
 * Runs ~50-100ms per image using native libvips (non-blocking).
 */
export async function processImage(base64: string, maxWidth = 1200, quality = 80): Promise<string> {
  const matches = base64.match(/^data:image\/(.*?);base64,(.*)$/);
  if (!matches) return base64;

  const buffer = Buffer.from(matches[2], 'base64');

  const processed = await sharp(buffer)
    .rotate()
    .resize(maxWidth, null, { withoutEnlargement: true })
    .jpeg({ quality, progressive: true })
    .toBuffer();

  return `data:image/jpeg;base64,${processed.toString('base64')}`;
}

/**
 * Generate a small thumbnail (400px, quality 60) for list/card views.
 * Typical output: 15-30KB vs 100-500KB for full image.
 */
export async function generateThumbnail(base64: string): Promise<string> {
  return processImage(base64, 400, 60);
}

/**
 * Compress a story image: max 1080px wide (phone screen), quality 80.
 * Stories are full-screen so keep higher quality than thumbnails.
 */
export async function processStoryImage(base64: string): Promise<string> {
  return processImage(base64, 1080, 80);
}

/**
 * Compress an avatar: 200px square crop, quality 60.
 */
export async function processAvatar(base64: string): Promise<string> {
  const matches = base64.match(/^data:image\/(.*?);base64,(.*)$/);
  if (!matches) return base64;

  const buffer = Buffer.from(matches[2], 'base64');

  const processed = await sharp(buffer)
    .rotate()
    .resize(200, 200, { fit: 'cover' })
    .jpeg({ quality: 60 })
    .toBuffer();

  return `data:image/jpeg;base64,${processed.toString('base64')}`;
}
