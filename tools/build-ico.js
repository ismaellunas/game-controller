'use strict';

// One-off dev utility: packs a set of square PNGs into a single multi-resolution
// Windows .ico file (ICONDIR + ICONDIRENTRY headers, PNG-compressed entries —
// supported since Windows Vista, used by Explorer/taskbar/installers alike).
// No external dependency needed. Run with: node tools/build-ico.js
const fs = require('fs');
const path = require('path');

const SRC_DIR = path.join(__dirname, '..', 'assets', 'ico-src');
const SIZES = [16, 32, 64, 128, 256];
const OUTPUT_PATH = path.join(__dirname, '..', 'assets', 'icon.ico');

function readPngFor(size) {
  const exactPath = path.join(SRC_DIR, `icon-${size}.png`);
  if (fs.existsSync(exactPath)) return fs.readFileSync(exactPath);
  throw new Error(`Missing source PNG for size ${size}: ${exactPath}`);
}

function buildIco(sizes) {
  const images = sizes.map((size) => ({ size, data: readPngFor(size) }));

  const headerSize = 6;
  const entrySize = 16;
  const dirSize = headerSize + entrySize * images.length;

  const header = Buffer.alloc(headerSize);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: 1 = icon
  header.writeUInt16LE(images.length, 4);

  const entries = [];
  const dataBuffers = [];
  let offset = dirSize;

  for (const { size, data } of images) {
    const entry = Buffer.alloc(entrySize);
    const dim = size >= 256 ? 0 : size; // 0 means 256 in ICO format
    entry.writeUInt8(dim, 0); // width
    entry.writeUInt8(dim, 1); // height
    entry.writeUInt8(0, 2); // color palette
    entry.writeUInt8(0, 3); // reserved
    entry.writeUInt16LE(1, 4); // color planes
    entry.writeUInt16LE(32, 6); // bits per pixel
    entry.writeUInt32LE(data.length, 8); // size of image data
    entry.writeUInt32LE(offset, 12); // offset of image data
    entries.push(entry);
    dataBuffers.push(data);
    offset += data.length;
  }

  return Buffer.concat([header, ...entries, ...dataBuffers]);
}

const ico = buildIco(SIZES);
fs.writeFileSync(OUTPUT_PATH, ico);
console.log(`Wrote ${OUTPUT_PATH} (${ico.length} bytes, sizes: ${SIZES.join(', ')})`);
