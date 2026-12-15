import fs from "fs/promises";
import path from "path";
import sharp from "sharp";
import { pdf } from "pdf-to-img";

const MAX_WIDTH = 2000;

async function savePage(input, outDir, pageNo) {
  const file = `page-${pageNo}.jpg`;
  const info = await sharp(input)
    .flatten({ background: "#ffffff" })
    .resize({ width: MAX_WIDTH, withoutEnlargement: true })
    .jpeg({ quality: 85 })
    .toFile(path.join(outDir, file));
  return { pageNo, file, path: path.join(outDir, file), width: info.width, height: info.height };
}

/**
 * Hatiin ang uploaded file (multi-page TIF, PDF, o image) into one JPG per page.
 * Ito ang gagamitin ng viewer at ng OCR, para pareho ang page numbers nila.
 */
export async function rasterizeDocument(srcPath, outDir) {
  await fs.mkdir(outDir, { recursive: true });
  const ext = path.extname(srcPath).toLowerCase();
  const pages = [];

  if (ext === ".pdf") {
    const doc = await pdf(srcPath, { scale: 2 });
    let pageNo = 1;
    for await (const png of doc) {
      pages.push(await savePage(png, outDir, pageNo++));
    }
  } else {
    const meta = await sharp(srcPath).metadata();
    const total = meta.pages || 1;
    for (let i = 0; i < total; i++) {
      const buf = await sharp(srcPath, { page: i }).toBuffer();
      pages.push(await savePage(buf, outDir, i + 1));
    }
  }

  if (!pages.length) throw new Error("Document has no pages");
  return pages;
}
