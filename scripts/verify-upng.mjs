// Confirm upng-js can decode a real PNG buffer in our runtime. Catches
// surprises like missing zlib or unsupported color types before we ship.
//
// Run: node scripts/verify-upng.mjs

import zlib from "node:zlib";
import UPNG from "upng-js";

// Hand-build a minimal 4x4 RGB PNG (no alpha, no filter).
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcInput = Buffer.concat([typeBuf, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(crcInput) >>> 0, 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return c ^ 0xffffffff;
}

const W = 4, H = 4;
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 2; // color type RGB
ihdr[10] = 0;
ihdr[11] = 0;
ihdr[12] = 0;

// Each row: 1-byte filter (0) + 3*W bytes RGB
const raw = Buffer.alloc(H * (1 + 3 * W));
for (let y = 0; y < H; y++) {
  const off = y * (1 + 3 * W);
  raw[off] = 0;
  for (let x = 0; x < W; x++) {
    const i = off + 1 + x * 3;
    raw[i] = x === 0 ? 220 : 30;     // R
    raw[i + 1] = 80;                  // G
    raw[i + 2] = y === 0 ? 200 : 30;  // B
  }
}
const idatData = zlib.deflateSync(raw);

const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk("IHDR", ihdr),
  chunk("IDAT", idatData),
  chunk("IEND", Buffer.alloc(0)),
]);

const decoded = UPNG.decode(png.buffer.slice(png.byteOffset, png.byteOffset + png.byteLength));
const rgba = new Uint8Array(UPNG.toRGBA8(decoded)[0]);

console.log("decoded:", decoded.width, "x", decoded.height);
if (decoded.width !== W || decoded.height !== H) throw new Error("size mismatch");
if (rgba.length !== W * H * 4) throw new Error("rgba length mismatch");

// Sample top-left and bottom-right pixels
const tl = rgba.slice(0, 4);
const br = rgba.slice((W * H - 1) * 4, W * H * 4);
console.log("top-left:", Array.from(tl));
console.log("bot-right:", Array.from(br));

if (tl[0] !== 220 || tl[2] !== 200) throw new Error("top-left RGB wrong");
if (br[0] !== 30 || br[2] !== 30) throw new Error("bot-right RGB wrong");

console.log("\n✓ upng-js round-trip decode OK");
