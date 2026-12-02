import fs from "node:fs";
import path from "node:path";

export interface StoredObject {
  bytes: Uint8Array;
  contentType: string;
}

export interface PrivateStorageProvider {
  put(key: string, bytes: Uint8Array, contentType: string): Promise<void>;
  get(key: string): Promise<StoredObject | null>;
  delete(key: string): Promise<void>;
}

interface R2BucketLike {
  put(key: string, value: ArrayBuffer | Uint8Array, options?: { httpMetadata?: { contentType?: string } }): Promise<unknown>;
  get(key: string): Promise<{ arrayBuffer(): Promise<ArrayBuffer>; httpMetadata?: { contentType?: string } } | null>;
  delete(key: string): Promise<void>;
}

function assertSafeStorageKey(key: string): void {
  if (!/^[a-z0-9/_-]+\.(jpg|png|webp)$/i.test(key) || key.includes("..")) {
    throw new Error("Unsafe storage key rejected");
  }
}

class LocalPrivateDiskStorage implements PrivateStorageProvider {
  private baseDir: string;

  constructor(baseDir: string) {
    this.baseDir = path.resolve(baseDir);
  }

  private resolveSafePath(key: string): string {
    assertSafeStorageKey(key);
    const full = path.resolve(this.baseDir, key);
    if (!full.startsWith(this.baseDir + path.sep)) {
      throw new Error("Path traversal attempt blocked");
    }
    return full;
  }

  async put(key: string, bytes: Uint8Array, contentType: string): Promise<void> {
    const filePath = this.resolveSafePath(key);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, bytes);
    fs.writeFileSync(`${filePath}.meta.json`, JSON.stringify({ contentType }), "utf8");
  }

  async get(key: string): Promise<StoredObject | null> {
    const filePath = this.resolveSafePath(key);
    if (!fs.existsSync(filePath)) return null;
    const buf = fs.readFileSync(filePath);
    let contentType = "application/octet-stream";
    if (fs.existsSync(`${filePath}.meta.json`)) {
      try {
        const meta = JSON.parse(fs.readFileSync(`${filePath}.meta.json`, "utf8")) as {
          contentType?: string;
        };
        if (meta.contentType) contentType = meta.contentType;
      } catch {
        // fall back
      }
    }
    return { bytes: new Uint8Array(buf), contentType };
  }

  async delete(key: string): Promise<void> {
    const filePath = this.resolveSafePath(key);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    if (fs.existsSync(`${filePath}.meta.json`)) fs.unlinkSync(`${filePath}.meta.json`);
  }
}

class MemoryPrivateStorage implements PrivateStorageProvider {
  private store = new Map<string, StoredObject>();

  async put(key: string, bytes: Uint8Array, contentType: string): Promise<void> {
    assertSafeStorageKey(key);
    this.store.set(key, { bytes: new Uint8Array(bytes), contentType });
  }

  async get(key: string): Promise<StoredObject | null> {
    assertSafeStorageKey(key);
    return this.store.get(key) ?? null;
  }

  async delete(key: string): Promise<void> {
    assertSafeStorageKey(key);
    this.store.delete(key);
  }
}

class CloudflareR2PrivateStorage implements PrivateStorageProvider {
  constructor(private bucket: R2BucketLike) {}

  async put(key: string, bytes: Uint8Array, contentType: string): Promise<void> {
    assertSafeStorageKey(key);
    await this.bucket.put(key, bytes, { httpMetadata: { contentType } });
  }

  async get(key: string): Promise<StoredObject | null> {
    assertSafeStorageKey(key);
    const obj = await this.bucket.get(key);
    if (!obj) return null;
    const ab = await obj.arrayBuffer();
    return {
      bytes: new Uint8Array(ab),
      contentType: obj.httpMetadata?.contentType ?? "application/octet-stream",
    };
  }

  async delete(key: string): Promise<void> {
    assertSafeStorageKey(key);
    await this.bucket.delete(key);
  }
}

export function createMemoryPrivateStorageForTest(): PrivateStorageProvider {
  return new MemoryPrivateStorage();
}

export async function getPrivateStorage(): Promise<PrivateStorageProvider> {
  // Provider abstraction (D-01 Deferred): supports Cloudflare R2 binding if configured later,
  // or local private disk outside `public/` (`.local-data/private-storage/`) for local dev/staging.
  if (process.env.USE_LOCAL_SQLITE !== "true") {
    try {
      const cf = await import("@opennextjs/cloudflare");
      const ctx = await cf.getCloudflareContext({ async: true });
      const env = ctx?.env as { PRIVATE_SLIPS_BUCKET?: R2BucketLike } | undefined;
      if (env?.PRIVATE_SLIPS_BUCKET) {
        return new CloudflareR2PrivateStorage(env.PRIVATE_SLIPS_BUCKET);
      }
    } catch {
      // Not running in Workers context
    }
  }

  const baseDir =
    process.env.LOCAL_PRIVATE_STORAGE_DIR ||
    path.resolve(process.cwd(), ".local-data/private-storage");
  return new LocalPrivateDiskStorage(baseDir);
}
