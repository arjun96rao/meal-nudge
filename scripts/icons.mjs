import { mkdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const iconsDir = join(root, 'public', 'icons');

const jobs = [
  { src: 'icon.svg', dest: 'icon-192.png', size: 192 },
  { src: 'icon.svg', dest: 'icon-512.png', size: 512 },
  { src: 'icon-maskable.svg', dest: 'maskable-192.png', size: 192 },
  { src: 'icon-maskable.svg', dest: 'maskable-512.png', size: 512 },
  { src: 'icon-maskable.svg', dest: 'apple-touch-180.png', size: 180 },
];

await mkdir(iconsDir, { recursive: true });

for (const job of jobs) {
  const svg = await readFile(join(iconsDir, job.src));
  await sharp(svg, { density: 384 })
    .resize(job.size, job.size)
    .png()
    .toFile(join(iconsDir, job.dest));
  console.log(`wrote ${job.dest}`);
}
