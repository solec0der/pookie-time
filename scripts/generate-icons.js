const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

// SVG icon template
const createSvg = (size) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="${size}" height="${size}">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#F4966E"/>
      <stop offset="100%" style="stop-color:#FFB5A8"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="108" fill="url(#bg)"/>
  <g transform="translate(256,256)">
    <path d="M0,-80 C50,-130 130,-80 130,0 C130,80 0,160 0,160 C0,160 -130,80 -130,0 C-130,-80 -50,-130 0,-80" 
          fill="white" 
          transform="scale(1.3) translate(0,-10)"/>
    <circle cx="0" cy="15" r="8" fill="#F4966E"/>
    <line x1="0" y1="15" x2="0" y2="-25" stroke="#F4966E" stroke-width="8" stroke-linecap="round"/>
    <line x1="0" y1="15" x2="25" y2="15" stroke="#F4966E" stroke-width="6" stroke-linecap="round"/>
  </g>
</svg>`;

const sizes = [72, 96, 128, 144, 152, 192, 384, 512];
const iconsDir = path.join(__dirname, '../public/icons');
const publicDir = path.join(__dirname, '../public');

// Ensure directory exists
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

async function generateIcons() {
  const baseSvg = Buffer.from(createSvg(512));

  for (const size of sizes) {
    try {
      await sharp(baseSvg)
        .resize(size, size)
        .png()
        .toFile(path.join(iconsDir, `icon-${size}x${size}.png`));
      console.log(`Generated icon-${size}x${size}.png`);
    } catch (err) {
      console.error(`Error generating ${size}x${size}:`, err.message);
    }
  }

  // Generate apple-touch-icon (180x180)
  try {
    await sharp(baseSvg)
      .resize(180, 180)
      .png()
      .toFile(path.join(publicDir, 'apple-touch-icon.png'));
    console.log('Generated apple-touch-icon.png');
  } catch (err) {
    console.error('Error generating apple-touch-icon:', err.message);
  }

  // Generate favicon.ico (32x32)
  try {
    await sharp(baseSvg)
      .resize(32, 32)
      .png()
      .toFile(path.join(publicDir, 'favicon.png'));
    console.log('Generated favicon.png');
  } catch (err) {
    console.error('Error generating favicon:', err.message);
  }

  console.log('Icon generation complete!');
}

generateIcons().catch(console.error);
