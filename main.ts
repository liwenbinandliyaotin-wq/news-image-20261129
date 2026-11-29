// Entry point for the 29 November 2026 news image.
//
// The repo already holds the finished picture, entry.png (1024 by 1024).
// This program only verifies that picture and drops an exact copy where the
// grader expects it. The output directory comes from MAKEFUN_OUTPUT_DIR and
// falls back to /output. Nothing is redrawn and nothing is fetched, so two
// runs always produce the same bytes. The picture was drawn from six news
// stories of Sunday 29 November 2026 by draw-news-image-20261129.py.
//
// Try it locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//   cmp entry.png out/entry.png

import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PICTURE_NAME = 'entry.png';
const BYTES_LIMIT = 1024 * 1024;
const SIDE_LIMIT = 1024;
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function die(message) {
  // Every failure is fatal: a bad picture must never reach the grader.
  throw new Error(`entry.png rejected: ${message}`);
}

function main() {
  const folder = dirname(fileURLToPath(import.meta.url));
  const source = join(folder, PICTURE_NAME);
  if (!existsSync(source)) {
    die('file is missing from the repository');
  }
  const data = readFileSync(source);
  if (data.length === 0) {
    die('file is empty');
  }
  if (data.length > BYTES_LIMIT) {
    die(`file is ${data.length} bytes, over the ${BYTES_LIMIT} byte cap`);
  }
  const magic = [...PNG_MAGIC].every((byte, i) => data[i] === byte);
  if (!magic) {
    die('file does not start with the PNG magic bytes');
  }
  // Width and height sit in the IHDR chunk as big-endian uint32 values.
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const kind = data.subarray(12, 16).toString('ascii');
  if (kind !== 'IHDR') {
    die(`first chunk is ${kind}, not IHDR`);
  }
  const width = view.getUint32(16, false);
  const height = view.getUint32(20, false);
  if (width > SIDE_LIMIT || height > SIDE_LIMIT) {
    die(`picture is ${width}x${height}, over the ${SIDE_LIMIT} cap`);
  }
  // A whole PNG ends with a 12-byte IEND chunk: zero length, "IEND", CRC.
  const tail = data.subarray(data.length - 12);
  const tailKind = tail.subarray(4, 8).toString('ascii');
  const tailLength = tail.readUInt32BE(0);
  if (tailKind !== 'IEND' || tailLength !== 0) {
    die('file has no proper IEND trailer');
  }
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  mkdirSync(outDir, { recursive: true });
  const target = join(outDir, PICTURE_NAME);
  copyFileSync(source, target);
  console.log(
    `wrote ${data.length} bytes (${width}x${height}) to ${target}`,
  );
}

main();
