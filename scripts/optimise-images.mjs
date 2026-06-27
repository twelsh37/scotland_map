import { readdir, mkdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = process.cwd();
const originalsDir = path.join(root, "originals");
const outputDir = path.join(root, "public", "route-images");
const manifestPath = path.join(root, "lib", "image-manifest.ts");
const supportedExtensions = new Set([".jpg", ".jpeg"]);

function slugify(fileName) {
  return path
    .parse(fileName)
    .name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function directoryExists(directory) {
  try {
    const stats = await stat(directory);
    return stats.isDirectory();
  } catch {
    return false;
  }
}

async function main() {
  if (!(await directoryExists(originalsDir))) {
    throw new Error("The originals directory is missing. Create originals/ and add JPG files.");
  }

  await mkdir(outputDir, { recursive: true });

  const files = (await readdir(originalsDir)).filter((file) =>
    supportedExtensions.has(path.extname(file).toLowerCase()),
  );

  if (files.length === 0) {
    console.info("[info] images.optimise_skipped", {
      reason: "No JPG files found in originals/",
    });
    return;
  }

  const manifestEntries = [];

  for (const file of files) {
    const sourcePath = path.join(originalsDir, file);
    const slug = slugify(file);
    const outputFile = `${slug}-960.webp`;
    const outputPath = path.join(outputDir, outputFile);

    const info = await sharp(sourcePath)
      .rotate()
      .resize({ width: 960, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toFile(outputPath);

    manifestEntries.push({
      source: file,
      output: `/route-images/${outputFile}`,
      width: info.width,
      format: "webp",
    });

    console.info("[info] image.optimised", {
      source: file,
      output: outputFile,
      width: info.width,
      height: info.height,
      bytes: info.size,
    });
  }

  const manifest = `export type RouteImageManifestEntry = {
  source: string;
  output: string;
  width: number;
  format: "webp" | "avif" | "svg";
};

export const imageManifest: RouteImageManifestEntry[] = ${JSON.stringify(
    manifestEntries,
    null,
    2,
  )};
`;

  await writeFile(manifestPath, manifest);
}

main().catch((error) => {
  console.error("[error] images.optimise_failed", {
    message: error instanceof Error ? error.message : String(error),
  });
  process.exitCode = 1;
});
