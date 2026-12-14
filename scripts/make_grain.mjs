// 生成可平铺的胶片颗粒纹理：public/textures/grain.png
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const SIZE = 512;

const mulberry32 = (seed) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const rng = mulberry32(90210);
const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));

const stride = SIZE * 4 + 1;
const raw = Buffer.alloc(stride * SIZE);

for (let y = 0; y < SIZE; y += 1) {
  raw[y * stride] = 0;
  for (let x = 0; x < SIZE; x += 1) {
    const o = y * stride + 1 + x * 4;
    const fine = (rng() - 0.5) * 78;
    const coarse = (rng() - 0.5) * 26;
    const sparkle = rng() < 0.004 ? 46 : 0;
    const v = clamp(128 + fine + coarse + sparkle);
    raw[o] = v;
    raw[o + 1] = v;
    raw[o + 2] = v;
    raw[o + 3] = 255;
  }
}

const crcTable = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c;
  }
  return table;
})();

const crc32 = (buf) => {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
};

const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
};

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(SIZE, 0);
ihdr.writeUInt32BE(SIZE, 4);
ihdr[8] = 8;
ihdr[9] = 6;
ihdr[10] = 0;
ihdr[11] = 0;
ihdr[12] = 0;

const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 8 })),
  chunk("IEND", Buffer.alloc(0)),
]);

const target = resolve(process.cwd(), "public/textures/grain.png");
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, png);
console.log("grain texture:", target, png.length, "bytes");
