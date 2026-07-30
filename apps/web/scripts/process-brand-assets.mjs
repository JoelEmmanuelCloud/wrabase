import sharp from "sharp";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(__dirname, "..", "public");

async function makeMaskedVariant(inputPath, outputPath, rgb, { fromAlpha, threshold }) {
  const image = sharp(inputPath).ensureAlpha();
  const { data, info } = await image.raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const out = Buffer.alloc(width * height * 4);

  for (let i = 0; i < width * height; i++) {
    const srcIdx = i * channels;
    const r = data[srcIdx];
    const g = data[srcIdx + 1];
    const b = data[srcIdx + 2];
    const a = data[srcIdx + 3];

    let alpha;
    if (fromAlpha) {
      alpha = a;
    } else {
      const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
      alpha = luminance < threshold ? 255 : 0;
    }

    const dstIdx = i * 4;
    out[dstIdx] = rgb[0];
    out[dstIdx + 1] = rgb[1];
    out[dstIdx + 2] = rgb[2];
    out[dstIdx + 3] = alpha;
  }

  await sharp(out, { raw: { width, height, channels: 4 } })
    .trim()
    .png()
    .toFile(outputPath);
}

async function main() {
  const wordmarkSrc = path.join(publicDir, "wrabase-logo.png");
  const iconSrc = path.join(publicDir, "wrabase-icon.png");

  await makeMaskedVariant(wordmarkSrc, path.join(publicDir, "wordmark-black.png"), [0, 0, 0], {
    fromAlpha: false,
    threshold: 128,
  });
  await makeMaskedVariant(wordmarkSrc, path.join(publicDir, "wordmark-white.png"), [255, 255, 255], {
    fromAlpha: false,
    threshold: 128,
  });
  await makeMaskedVariant(iconSrc, path.join(publicDir, "icon-black.png"), [0, 0, 0], {
    fromAlpha: true,
  });
  await makeMaskedVariant(iconSrc, path.join(publicDir, "icon-white.png"), [255, 255, 255], {
    fromAlpha: true,
  });

  console.log("Done");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
