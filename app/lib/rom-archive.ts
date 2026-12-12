/**
 * Lightweight zero-dependency ZIP extractor for .gba ROM archives.
 * Runs 100% client-side using standard ZIP central directory parsing + DecompressionStream.
 */

export interface ExtractedRomFile {
  fileName: string;
  bytes: Uint8Array;
}

function readU16LE(buf: Uint8Array, offset: number): number {
  return buf[offset] | (buf[offset + 1] << 8);
}

function readU32LE(buf: Uint8Array, offset: number): number {
  return (
    (buf[offset] |
      (buf[offset + 1] << 8) |
      (buf[offset + 2] << 16) |
      (buf[offset + 3] << 24)) >>>
    0
  );
}

async function inflateRawBytes(compressed: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === "undefined") {
    throw new Error(
      "Your browser does not support built-in ZIP decompression. Please unzip the .gba file first."
    );
  }
  const copy = new Uint8Array(compressed.byteLength);
  copy.set(compressed);
  const stream = new Blob([copy])
    .stream()
    .pipeThrough(new DecompressionStream("deflate-raw"));
  const outBuf = await new Response(stream).arrayBuffer();
  return new Uint8Array(outBuf);
}

/**
 * Finds and extracts the first .gba file inside a standard ZIP archive.
 * Supports compression methods 0 (Stored) and 8 (Deflate).
 */
export async function extractGbaFromZip(
  zipBytes: Uint8Array
): Promise<ExtractedRomFile> {
  if (zipBytes.length < 22) {
    throw new Error("Archive is too small to be a valid ZIP file.");
  }

  // Locate End of Central Directory (EOCD) signature 0x06054b50
  const searchStart = Math.max(0, zipBytes.length - 65557);
  let eocdOffset = -1;
  for (let i = zipBytes.length - 22; i >= searchStart; i -= 1) {
    if (
      zipBytes[i] === 0x50 &&
      zipBytes[i + 1] === 0x4b &&
      zipBytes[i + 2] === 0x05 &&
      zipBytes[i + 3] === 0x06
    ) {
      eocdOffset = i;
      break;
    }
  }

  if (eocdOffset === -1) {
    throw new Error("Could not read ZIP directory header.");
  }

  const totalEntries = readU16LE(zipBytes, eocdOffset + 10);
  const centralDirOffset = readU32LE(zipBytes, eocdOffset + 16);

  const decoder = new TextDecoder();
  let offset = centralDirOffset;

  for (let i = 0; i < totalEntries; i += 1) {
    if (offset + 46 > zipBytes.length) break;
    if (readU32LE(zipBytes, offset) !== 0x02014b50) break;

    const method = readU16LE(zipBytes, offset + 10);
    const compressedSize = readU32LE(zipBytes, offset + 20);
    const nameLen = readU16LE(zipBytes, offset + 28);
    const extraLen = readU16LE(zipBytes, offset + 30);
    const commentLen = readU16LE(zipBytes, offset + 32);
    const localHeaderOffset = readU32LE(zipBytes, offset + 42);

    const entryName = decoder.decode(
      zipBytes.subarray(offset + 46, offset + 46 + nameLen)
    );
    offset += 46 + nameLen + extraLen + commentLen;

    if (
      entryName.endsWith("/") ||
      entryName.startsWith("__MACOSX/") ||
      !entryName.toLowerCase().endsWith(".gba")
    ) {
      continue;
    }

    if (
      localHeaderOffset + 30 > zipBytes.length ||
      readU32LE(zipBytes, localHeaderOffset) !== 0x04034b50
    ) {
      throw new Error("Corrupted local ZIP file header.");
    }

    const localNameLen = readU16LE(zipBytes, localHeaderOffset + 26);
    const localExtraLen = readU16LE(zipBytes, localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const dataEnd = dataStart + compressedSize;

    if (dataEnd > zipBytes.length) {
      throw new Error("ZIP entry extends past end of file.");
    }

    const payload = zipBytes.subarray(dataStart, dataEnd);
    const baseName = entryName.split("/").pop() ?? entryName;

    if (method === 0) {
      return { fileName: baseName, bytes: payload.slice() };
    }
    if (method === 8) {
      const inflated = await inflateRawBytes(payload);
      return { fileName: baseName, bytes: inflated };
    }
    throw new Error(
      `Unsupported ZIP compression method (${method}). Please unzip the .gba file first.`
    );
  }

  throw new Error(
    "No .gba ROM file was found inside this .zip archive."
  );
}
