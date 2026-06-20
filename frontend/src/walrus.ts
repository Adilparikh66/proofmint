// Minimal Walrus testnet helper. Walrus is Sui's decentralized storage.
// On testnet, public publisher/aggregator endpoints are free to use and need
// no wallet or auth. Public endpoints cap uploads at ~10 MiB — fine for a demo.
//
// NOTE: community endpoints rotate. For a hackathon demo the Mysten reference
// testnet endpoints below are the safest default.

export const WALRUS_PUBLISHER = "https://publisher.walrus-testnet.walrus.space";
export const WALRUS_AGGREGATOR = "https://aggregator.walrus-testnet.walrus.space";

export interface WalrusUploadResult {
  blobId: string;
  // The object id only exists when the blob was newly created (not when it
  // already existed and was just certified again).
  suiObjectId?: string;
  raw: unknown;
}

/** Store a file/blob on Walrus testnet for `epochs` storage epochs. */
export async function uploadToWalrus(
  data: Blob | ArrayBuffer | Uint8Array,
  epochs = 5,
): Promise<WalrusUploadResult> {
  const res = await fetch(`${WALRUS_PUBLISHER}/v1/blobs?epochs=${epochs}`, {
    method: "PUT",
    body: data instanceof Blob ? data : new Blob([data as BlobPart]),
  });

  if (!res.ok) {
    throw new Error(`Walrus upload failed: ${res.status} ${res.statusText}`);
  }

  const json = await res.json();

  // The publisher returns one of two shapes depending on whether the blob is
  // newly created or already existed.
  const newlyCreated = json.newlyCreated?.blobObject;
  const alreadyCertified = json.alreadyCertified;

  const blobId: string =
    newlyCreated?.blobId ?? alreadyCertified?.blobId ?? "";

  if (!blobId) throw new Error("Could not find blobId in Walrus response");

  return {
    blobId,
    suiObjectId: newlyCreated?.id,
    raw: json,
  };
}

/** Public URL to read a stored blob back. */
export function walrusUrl(blobId: string): string {
  return `${WALRUS_AGGREGATOR}/v1/blobs/${blobId}`;
}

/** SHA-256 of a file, returned as both bytes and a hex string. */
export async function sha256(
  data: ArrayBuffer,
): Promise<{ bytes: Uint8Array; hex: string }> {
  const digest = await crypto.subtle.digest("SHA-256", data);
  const bytes = new Uint8Array(digest);
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  return { bytes, hex };
}
