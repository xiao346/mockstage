const BAYER_4X4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

interface ColorBucket {
  pixels: number[];
}

function buildMedianCutPalette(rgba: Uint8ClampedArray, maxColors: number): Uint8Array {
  const sampleStep = Math.max(1, Math.floor(rgba.length / 4 / 8000)) * 4;
  const unique = new Map<number, number>();

  for (let i = 0; i < rgba.length; i += sampleStep) {
    if (rgba[i + 3] < 128) continue;
    const r = rgba[i] & 0xf8;
    const g = rgba[i + 1] & 0xf8;
    const b = rgba[i + 2] & 0xf8;
    const key = (r << 16) | (g << 8) | b;
    if (!unique.has(key)) {
      unique.set(key, (rgba[i] << 16) | (rgba[i + 1] << 8) | rgba[i + 2]);
    }
  }

  const buckets: ColorBucket[] = [{ pixels: Array.from(unique.values()) }];
  if (buckets[0].pixels.length === 0) {
    buckets[0].pixels = [0x000000, 0xffffff];
  }

  while (buckets.length < maxColors) {
    let splitIdx = -1;
    let maxRange = -1;
    let splitChannel = 0;

    for (let i = 0; i < buckets.length; i++) {
      const px = buckets[i].pixels;
      if (px.length <= 1) continue;
      let rMin = 255, rMax = 0, gMin = 255, gMax = 0, bMin = 255, bMax = 0;
      for (const c of px) {
        const r = (c >> 16) & 0xff;
        const g = (c >> 8) & 0xff;
        const b = c & 0xff;
        if (r < rMin) rMin = r;
        if (r > rMax) rMax = r;
        if (g < gMin) gMin = g;
        if (g > gMax) gMax = g;
        if (b < bMin) bMin = b;
        if (b > bMax) bMax = b;
      }
      const rSpan = rMax - rMin;
      const gSpan = gMax - gMin;
      const bSpan = bMax - bMin;
      const bestSpan = Math.max(rSpan, gSpan, bSpan);
      if (bestSpan > maxRange) {
        maxRange = bestSpan;
        splitIdx = i;
        splitChannel = bestSpan === rSpan ? 16 : bestSpan === gSpan ? 8 : 0;
      }
    }

    if (splitIdx === -1 || maxRange === 0) break;

    const chosen = buckets[splitIdx].pixels;
    chosen.sort((a, b) => ((a >> splitChannel) & 0xff) - ((b >> splitChannel) & 0xff));
    const mid = chosen.length >> 1;
    buckets.splice(
      splitIdx,
      1,
      { pixels: chosen.slice(0, mid) },
      { pixels: chosen.slice(mid) }
    );
  }

  const palette = new Uint8Array(256 * 3);
  for (let i = 0; i < buckets.length && i < maxColors; i++) {
    const px = buckets[i].pixels;
    let sr = 0, sg = 0, sb = 0;
    for (const c of px) {
      sr += (c >> 16) & 0xff;
      sg += (c >> 8) & 0xff;
      sb += c & 0xff;
    }
    const len = Math.max(1, px.length);
    palette[i * 3] = Math.round(sr / len);
    palette[i * 3 + 1] = Math.round(sg / len);
    palette[i * 3 + 2] = Math.round(sb / len);
  }
  return palette;
}

function quantizeFrame(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  palette: Uint8Array,
  colorCount: number,
  transparentIndex: number | null
): Uint8Array {
  const indices = new Uint8Array(width * height);
  const lut = new Int16Array(32 * 32 * 32).fill(-1);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const pIdx = y * width + x;
      const off = pIdx * 4;
      if (transparentIndex !== null && rgba[off + 3] < 128) {
        indices[pIdx] = transparentIndex;
        continue;
      }

      const dither = (BAYER_4X4[((y & 3) << 2) | (x & 3)] - 7.5) * 1.15;
      const r = Math.max(0, Math.min(255, Math.round(rgba[off] + dither)));
      const g = Math.max(0, Math.min(255, Math.round(rgba[off + 1] + dither)));
      const b = Math.max(0, Math.min(255, Math.round(rgba[off + 2] + dither)));

      const lutKey = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
      let best = lut[lutKey];
      if (best === -1) {
        let bestDist = Infinity;
        best = 0;
        for (let i = 0; i < colorCount; i++) {
          const dr = r - palette[i * 3];
          const dg = g - palette[i * 3 + 1];
          const db = b - palette[i * 3 + 2];
          const dist = dr * dr + dg * dg + db * db;
          if (dist < bestDist) {
            bestDist = dist;
            best = i;
          }
        }
        lut[lutKey] = best;
      }
      indices[pIdx] = best;
    }
  }

  return indices;
}

function lzwEncode(indices: Uint8Array, minCodeSize = 8): Uint8Array {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  const out: number[] = [];

  let curByte = 0;
  let curBits = 0;
  const writeBits = (code: number, size: number) => {
    curByte |= code << curBits;
    curBits += size;
    while (curBits >= 8) {
      out.push(curByte & 0xff);
      curByte >>= 8;
      curBits -= 8;
    }
  };

  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;
  const tableSize = 16384;
  const keys = new Int32Array(tableSize).fill(-1);
  const vals = new Int16Array(tableSize);

  const resetTable = () => {
    keys.fill(-1);
    nextCode = eoiCode + 1;
    codeSize = minCodeSize + 1;
  };

  const findOrInsert = (prefix: number, char: number): number => {
    const key = (prefix << 8) | char;
    let slot = ((key * 2654435761) >>> 18) & (tableSize - 1);
    while (keys[slot] !== -1) {
      if (keys[slot] === key) {
        return vals[slot];
      }
      slot = (slot + 1) & (tableSize - 1);
    }
    if (nextCode < 4096) {
      keys[slot] = key;
      vals[slot] = nextCode;
      nextCode++;
    }
    return -1;
  };

  writeBits(clearCode, codeSize);
  let prefix = indices[0];

  for (let i = 1; i < indices.length; i++) {
    const c = indices[i];
    const hit = findOrInsert(prefix, c);
    if (hit !== -1) {
      prefix = hit;
    } else {
      writeBits(prefix, codeSize);
      if (nextCode - 1 === 1 << codeSize && codeSize < 12) {
        codeSize++;
      } else if (nextCode >= 4096) {
        writeBits(clearCode, codeSize);
        resetTable();
      }
      prefix = c;
    }
  }

  writeBits(prefix, codeSize);
  writeBits(eoiCode, codeSize);
  if (curBits > 0) {
    out.push(curByte & 0xff);
  }

  return new Uint8Array(out);
}

class ByteWriter {
  private chunks: number[] = [];

  writeBytes(bytes: ArrayLike<number>): void {
    for (let i = 0; i < bytes.length; i++) {
      this.chunks.push(bytes[i] & 0xff);
    }
  }

  writeAscii(str: string): void {
    for (let i = 0; i < str.length; i++) {
      this.chunks.push(str.charCodeAt(i) & 0xff);
    }
  }

  writeU16LE(val: number): void {
    this.chunks.push(val & 0xff, (val >> 8) & 0xff);
  }

  writeSubBlocks(data: Uint8Array): void {
    let offset = 0;
    while (offset < data.length) {
      const len = Math.min(255, data.length - offset);
      this.chunks.push(len);
      for (let i = 0; i < len; i++) {
        this.chunks.push(data[offset + i]);
      }
      offset += len;
    }
    this.chunks.push(0);
  }

  toArrayBuffer(): ArrayBuffer {
    const out = new Uint8Array(new ArrayBuffer(this.chunks.length));
    out.set(this.chunks);
    return out.buffer;
  }
}

export interface GifWorkerInput {
  width: number;
  height: number;
  delayCs: number;
  transparent: boolean;
  frameBuffers: ArrayBuffer[];
}

export type GifWorkerOutput =
  | { type: 'progress'; currentFrame: number; totalFrames: number }
  | { type: 'done'; buffer: ArrayBuffer };

self.onmessage = (event: MessageEvent<GifWorkerInput>) => {
  const { width, height, delayCs, transparent, frameBuffers } = event.data;
  const frames = frameBuffers.map((buf) => new Uint8ClampedArray(buf));
  const totalFrames = frames.length;

  const writer = new ByteWriter();
  writer.writeAscii('GIF89a');
  writer.writeU16LE(width);
  writer.writeU16LE(height);
  writer.writeBytes([0xf7, 0, 0]);

  const maxColors = transparent ? 255 : 256;
  const transparentIndex = transparent ? 255 : null;

  const first = frames[0];
  const mid = frames[Math.floor(totalFrames / 2)];
  const samplePool = new Uint8ClampedArray(first.length + mid.length);
  samplePool.set(first, 0);
  samplePool.set(mid, first.length);
  const globalPalette = buildMedianCutPalette(samplePool, maxColors);

  writer.writeBytes(globalPalette);

  // NETSCAPE2.0 infinite loop extension
  writer.writeBytes([
    0x21, 0xff, 0x0b,
    0x4e, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2e, 0x30,
    0x03, 0x01, 0x00, 0x00, 0x00,
  ]);

  for (let i = 0; i < totalFrames; i++) {
    const packed = transparent ? 0x09 : 0x04;
    writer.writeBytes([0x21, 0xf9, 0x04, packed]);
    writer.writeU16LE(delayCs);
    writer.writeBytes([transparentIndex ?? 0, 0x00]);

    writer.writeBytes([0x2c]);
    writer.writeU16LE(0);
    writer.writeU16LE(0);
    writer.writeU16LE(width);
    writer.writeU16LE(height);
    writer.writeBytes([0x00]);

    const indices = quantizeFrame(
      frames[i],
      width,
      height,
      globalPalette,
      maxColors,
      transparentIndex
    );
    writer.writeBytes([0x08]);
    const compressed = lzwEncode(indices, 8);
    writer.writeSubBlocks(compressed);

    const progressMsg: GifWorkerOutput = {
      type: 'progress',
      currentFrame: i + 1,
      totalFrames,
    };
    self.postMessage(progressMsg);
  }

  writer.writeBytes([0x3b]);
  const buffer = writer.toArrayBuffer();
  const doneMsg: GifWorkerOutput = { type: 'done', buffer };
  self.postMessage(doneMsg, { transfer: [buffer] });
};
