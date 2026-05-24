/**
 * Migration: Compress all existing listing images + generate thumbnails.
 * Also compress story images.
 * Run ONCE on server: node scripts/compress-images.js
 */

const mongoose = require('mongoose');
const sharp = require('sharp');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/gharsetu';

async function compressBase64(base64, maxWidth, quality) {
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

async function generateThumbnail(base64) {
  return compressBase64(base64, 400, 60);
}

async function migrate() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB');

  const Listing = mongoose.model('Listing', new mongoose.Schema({}, { strict: false }));
  const Story = mongoose.model('Story', new mongoose.Schema({}, { strict: false }));

  // --- Compress Listings ---
  const listings = await Listing.find({}).lean();
  console.log(`\nProcessing ${listings.length} listings...`);

  let listingSaved = 0;
  for (let i = 0; i < listings.length; i++) {
    const listing = listings[i];
    try {
      const update = {};

      if (listing.images && listing.images.length > 0) {
        // Compress full images
        const compressedImages = [];
        for (const img of listing.images) {
          if (typeof img === 'string' && img.startsWith('data:image/')) {
            const origSize = Buffer.byteLength(img, 'utf8');
            const compressed = await compressBase64(img, 1200, 80);
            const newSize = Buffer.byteLength(compressed, 'utf8');
            compressedImages.push(compressed);
            if (origSize > newSize) {
              listingSaved += (origSize - newSize);
            }
          } else {
            compressedImages.push(img);
          }
        }
        update.images = compressedImages;

        // Generate thumbnail from first image
        try {
          update.thumbnail = await generateThumbnail(compressedImages[0]);
        } catch {
          update.thumbnail = '';
        }
      } else {
        update.thumbnail = '';
      }

      await Listing.updateOne({ _id: listing._id }, { $set: update });
      console.log(`[${i + 1}/${listings.length}] ${listing.title} — done`);
    } catch (err) {
      console.error(`[${i + 1}] FAILED: ${listing._id} — ${err.message}`);
    }
  }

  console.log(`\nListings done. Saved ~${(listingSaved / 1024 / 1024).toFixed(2)} MB`);

  // --- Compress Stories ---
  const stories = await Story.find({}).lean();
  console.log(`\nProcessing ${stories.length} stories...`);

  let storySaved = 0;
  for (let i = 0; i < stories.length; i++) {
    const story = stories[i];
    try {
      if (story.image && typeof story.image === 'string' && story.image.startsWith('data:image/')) {
        const origSize = Buffer.byteLength(story.image, 'utf8');
        const compressed = await compressBase64(story.image, 1080, 80);
        const newSize = Buffer.byteLength(compressed, 'utf8');
        storySaved += Math.max(0, origSize - newSize);

        await Story.updateOne({ _id: story._id }, { $set: { image: compressed } });
        console.log(`[${i + 1}/${stories.length}] Story ${story._id} — ${(origSize / 1024).toFixed(0)}KB → ${(newSize / 1024).toFixed(0)}KB`);
      } else {
        console.log(`[${i + 1}/${stories.length}] Story ${story._id} — skipped (no base64 image)`);
      }
    } catch (err) {
      console.error(`[${i + 1}] FAILED: ${story._id} — ${err.message}`);
    }
  }

  console.log(`\nStories done. Saved ~${(storySaved / 1024 / 1024).toFixed(2)} MB`);
  console.log('\n=== Migration complete ===');

  await mongoose.disconnect();
  process.exit(0);
}

migrate().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
