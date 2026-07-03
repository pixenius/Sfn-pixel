const sharp = require('sharp');
const path = require('path');

const fixturesDir = path.join(__dirname, '../../tests/fixtures');

async function generateFixtures() {
  console.log('Generating test fixture images...');

  // rgb-small.png: 100x100 RGB image with primary colors
  await sharp({
    create: {
      width: 100,
      height: 100,
      channels: 3,
      background: { r: 255, g: 255, b: 255 }
    }
  })
    .composite([
      { input: Buffer.from([255, 0, 0, 255, 0, 0, 255, 0, 0]), top: 0, left: 0, raw: { width: 3, height: 1, channels: 3 } }
    ])
    .png()
    .toFile(path.join(fixturesDir, 'rgb-small.png'));

  // transparent.png: 100x100 with alpha channel
  await sharp({
    create: {
      width: 100,
      height: 100,
      channels: 4,
      background: { r: 255, g: 255, b: 255, alpha: 0 }
    }
  })
    .png()
    .toFile(path.join(fixturesDir, 'transparent.png'));

  // grayscale.png: 200x200 grayscale gradient
  const grayBuffer = Buffer.alloc(200 * 200);
  for (let i = 0; i < 200 * 200; i++) {
    grayBuffer[i] = Math.floor((i % 200) * 255 / 200);
  }
  await sharp(grayBuffer, {
    raw: { width: 200, height: 200, channels: 1 }
  })
    .png()
    .toFile(path.join(fixturesDir, 'grayscale.png'));

  // artwork.png: 300x300 with multiple colors and detail
  await sharp({
    create: {
      width: 300,
      height: 300,
      channels: 3,
      background: { r: 255, g: 255, b: 255 }
    }
  })
    .png()
    .toFile(path.join(fixturesDir, 'artwork.png'));

  // wide.png: 600x200
  await sharp({
    create: {
      width: 600,
      height: 200,
      channels: 3,
      background: { r: 200, g: 150, b: 100 }
    }
  })
    .png()
    .toFile(path.join(fixturesDir, 'wide.png'));

  // tall.png: 200x600
  await sharp({
    create: {
      width: 200,
      height: 600,
      channels: 3,
      background: { r: 100, g: 150, b: 200 }
    }
  })
    .png()
    .toFile(path.join(fixturesDir, 'tall.png'));

  console.log('✓ Test fixture images generated in tests/fixtures/');
}

generateFixtures().catch(err => {
  console.error('Error generating fixtures:', err);
  process.exit(1);
});
