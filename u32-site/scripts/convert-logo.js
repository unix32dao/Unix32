import sharp from 'sharp';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function convertToWebp() {
  try {
    await sharp(join(__dirname, '../public/images/logo.png'))
      .webp({ quality: 80 })
      .toFile(join(__dirname, '../public/images/logo.webp'));
    console.log('Conversion successful: logo.png -> logo.webp');
  } catch (err) {
    console.error('Error during conversion:', err);
  }
}

convertToWebp();