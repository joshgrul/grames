/**
 * Pure TypeScript Beat BPS1 patcher with IEEE 802.3 CRC32 verification.
 * Specification: https://github.com/blakesmith/rompatcher/blob/master/bps_spec.md
 */

export const FIRERED_V1_0_CRC32 = 0xdd88761c;
export const FRLG_PLUS_151_CRC32 = 0x964763c0;
export const FIRERED_V1_1_CRC32 = 0x84ee4776;
export const LEAFGREEN_V1_0_CRC32 = 0xd69c96cc;
export const LEAFGREEN_V1_1_CRC32 = 0xdaffecec;

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i += 1) {
    crc = CRC32_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function formatCrc32(value: number): string {
  return (value >>> 0).toString(16).padStart(8, "0").toUpperCase();
}

export interface BpsHeaderInfo {
  sourceSize: number;
  targetSize: number;
  metadata: string;
  sourceCrc32: number;
  targetCrc32: number;
  patchCrc32: number;
}

function readUint32LE(data: Uint8Array, offset: number): number {
  return (
    (data[offset] |
      (data[offset + 1] << 8) |
      (data[offset + 2] << 16) |
      (data[offset + 3] << 24)) >>>
    0
  );
}

class BpsReader {
  offset = 0;
  constructor(private readonly data: Uint8Array) {}

  readByte(): number {
    if (this.offset >= this.data.length) {
      throw new Error("Unexpected end of BPS patch data");
    }
    return this.data[this.offset++];
  }

  readVarInt(): number {
    let result = 0;
    let shift = 1;
    while (true) {
      const x = this.readByte();
      result += (x & 0x7f) * shift;
      if ((x & 0x80) !== 0) break;
      shift *= 128;
      result += shift;
    }
    return result;
  }
}

export function inspectBpsPatch(patch: Uint8Array): BpsHeaderInfo {
  if (
    patch.length < 16 ||
    patch[0] !== 0x42 || // B
    patch[1] !== 0x50 || // P
    patch[2] !== 0x53 || // S
    patch[3] !== 0x31 // 1
  ) {
    throw new Error("Invalid BPS1 patch header");
  }

  const reader = new BpsReader(patch);
  reader.offset = 4;
  const sourceSize = reader.readVarInt();
  const targetSize = reader.readVarInt();
  const metadataSize = reader.readVarInt();
  const metaBytes = patch.subarray(reader.offset, reader.offset + metadataSize);
  const metadata = new TextDecoder().decode(metaBytes);

  const sourceCrc32 = readUint32LE(patch, patch.length - 12);
  const targetCrc32 = readUint32LE(patch, patch.length - 8);
  const patchCrc32 = readUint32LE(patch, patch.length - 4);

  return {
    sourceSize,
    targetSize,
    metadata,
    sourceCrc32,
    targetCrc32,
    patchCrc32,
  };
}

/**
 * Applies a Beat BPS1 patch to `source` and verifies source, patch, and target CRC32 checksums.
 */
export function applyBpsPatch(
  source: Uint8Array,
  patch: Uint8Array
): Uint8Array {
  if (
    patch.length < 16 ||
    patch[0] !== 0x42 ||
    patch[1] !== 0x50 ||
    patch[2] !== 0x53 ||
    patch[3] !== 0x31
  ) {
    throw new Error("Invalid BPS1 patch file");
  }

  const expectedPatchCrc = readUint32LE(patch, patch.length - 4);
  const actualPatchCrc = crc32(patch.subarray(0, patch.length - 4));
  if (actualPatchCrc !== expectedPatchCrc) {
    throw new Error("Patch integrity check failed (CRC32 mismatch)");
  }

  const reader = new BpsReader(patch);
  reader.offset = 4;

  const sourceSize = reader.readVarInt();
  const targetSize = reader.readVarInt();
  const metadataSize = reader.readVarInt();
  reader.offset += metadataSize;

  if (source.length !== sourceSize) {
    throw new Error(
      `Source ROM size mismatch: expected ${sourceSize} bytes, received ${source.length} bytes`
    );
  }

  const expectedSourceCrc = readUint32LE(patch, patch.length - 12);
  const actualSourceCrc = crc32(source);
  if (actualSourceCrc !== expectedSourceCrc) {
    throw new Error(
      `Source ROM CRC32 mismatch: expected ${formatCrc32(expectedSourceCrc)}, got ${formatCrc32(actualSourceCrc)}`
    );
  }

  const target = new Uint8Array(targetSize);
  const actionsEnd = patch.length - 12;

  let outputOffset = 0;
  let sourceRelativeOffset = 0;
  let targetRelativeOffset = 0;

  while (reader.offset < actionsEnd) {
    const encoded = reader.readVarInt();
    const command = encoded & 3;
    const length = (encoded >>> 2) + 1;

    if (command === 0) {
      // SourceRead
      for (let i = 0; i < length; i += 1) {
        target[outputOffset] = source[outputOffset];
        outputOffset += 1;
      }
    } else if (command === 1) {
      // TargetRead
      for (let i = 0; i < length; i += 1) {
        target[outputOffset] = reader.readByte();
        outputOffset += 1;
      }
    } else if (command === 2) {
      // SourceCopy
      const delta = reader.readVarInt();
      sourceRelativeOffset += (delta & 1) !== 0 ? -(delta >>> 1) : delta >>> 1;
      for (let i = 0; i < length; i += 1) {
        target[outputOffset] = source[sourceRelativeOffset];
        outputOffset += 1;
        sourceRelativeOffset += 1;
      }
    } else {
      // TargetCopy (must copy byte-by-byte to support overlapping runs)
      const delta = reader.readVarInt();
      targetRelativeOffset += (delta & 1) !== 0 ? -(delta >>> 1) : delta >>> 1;
      for (let i = 0; i < length; i += 1) {
        target[outputOffset] = target[targetRelativeOffset];
        outputOffset += 1;
        targetRelativeOffset += 1;
      }
    }
  }

  const expectedTargetCrc = readUint32LE(patch, patch.length - 8);
  const actualTargetCrc = crc32(target);
  if (actualTargetCrc !== expectedTargetCrc) {
    throw new Error(
      `Patched ROM CRC32 verification failed: expected ${formatCrc32(expectedTargetCrc)}, got ${formatCrc32(actualTargetCrc)}`
    );
  }

  return target;
}

export interface GbaHeaderInfo {
  title: string;
  gameCode: string;
}

export function readGbaHeader(bytes: Uint8Array): GbaHeaderInfo {
  if (bytes.length < 0xb2) {
    return { title: "", gameCode: "" };
  }
  let title = "";
  for (let i = 0xa0; i < 0xac; i += 1) {
    const ch = bytes[i];
    if (ch === 0) break;
    if (ch >= 32 && ch <= 126) title += String.fromCharCode(ch);
  }
  let gameCode = "";
  for (let i = 0xac; i < 0xb0; i += 1) {
    const ch = bytes[i];
    if (ch >= 32 && ch <= 126) gameCode += String.fromCharCode(ch);
  }
  return { title: title.trim(), gameCode: gameCode.trim() };
}

export type RomDetectionResult =
  | { kind: "firered-v1.0"; crc: string; header: GbaHeaderInfo }
  | { kind: "frlg-plus-1.5.1"; crc: string; header: GbaHeaderInfo }
  | { kind: "firered-v1.1"; crc: string; header: GbaHeaderInfo }
  | { kind: "leafgreen-v1.0" | "leafgreen-v1.1"; crc: string; header: GbaHeaderInfo }
  | { kind: "other-gba"; crc: string; header: GbaHeaderInfo };

export function detectGbaRom(bytes: Uint8Array): RomDetectionResult {
  const checksum = crc32(bytes);
  const crc = formatCrc32(checksum);
  const header = readGbaHeader(bytes);
  if (checksum === FIRERED_V1_0_CRC32) {
    return { kind: "firered-v1.0", crc, header };
  }
  if (checksum === FRLG_PLUS_151_CRC32) {
    return { kind: "frlg-plus-1.5.1", crc, header };
  }
  if (checksum === FIRERED_V1_1_CRC32) {
    return { kind: "firered-v1.1", crc, header };
  }
  if (checksum === LEAFGREEN_V1_0_CRC32) {
    return { kind: "leafgreen-v1.0", crc, header };
  }
  if (checksum === LEAFGREEN_V1_1_CRC32) {
    return { kind: "leafgreen-v1.1", crc, header };
  }
  return { kind: "other-gba", crc, header };
}
