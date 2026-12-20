// Checked against the author's v1.5.1 release. The patch is supplied by the
// player and never downloaded by the app or included in the static build.
export const PATCH_RELEASE =
  "https://github.com/Deokishisu/FRLG-Plus/releases/tag/v1.5.1";
const expectedSize = 1549850;
const expectedHash =
  "1f35d2ec9acc94b12d86055dccf3bb03a8593622d9eabf7f9dd538d87fe38d53";

export async function readLocalPatch(file: File): Promise<Uint8Array> {
  const wrongFile = "Choose frlgPlus.bps from the author’s v1.5.1 release.";
  if (!file.name.toLowerCase().endsWith(".bps") || file.size !== expectedSize) {
    throw new Error(wrongFile);
  }
  if (!globalThis.crypto?.subtle) {
    throw new Error(
      "Use HTTPS or localhost to verify the patch in your browser."
    );
  }
  const bytes = await file.arrayBuffer();
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  const hex = Array.from(hash, (b) => b.toString(16).padStart(2, "0")).join("");
  if (hex !== expectedHash) throw new Error(wrongFile);
  return new Uint8Array(bytes);
}
