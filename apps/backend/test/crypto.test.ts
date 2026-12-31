import { describe, expect, it } from "vitest";
import {
  decryptField,
  encryptField,
  hashOpaqueToken,
  hashPassword,
  parseMasterKey,
  verifyPassword,
} from "../src/lib/crypto.js";

describe("Security crypto primitives", () => {
  it("hashes and verifies passwords with Argon2id", async () => {
    const hash = await hashPassword("correct-horse-battery-staple-42");
    expect(hash.startsWith("$argon2id$")).toBe(true);
    expect(await verifyPassword(hash, "correct-horse-battery-staple-42")).toBe(true);
    expect(await verifyPassword(hash, "wrong-password")).toBe(false);
  });

  it("round-trips AES-256-GCM field encryption and detects tampering", () => {
    const key = parseMasterKey(Buffer.alloc(32, 3).toString("base64"));
    const plaintext = "+919876543210";
    const encrypted = encryptField(plaintext, key);
    expect(encrypted.startsWith("v1:")).toBe(true);
    expect(decryptField(encrypted, key)).toBe(plaintext);

    const parts = encrypted.split(":");
    parts[3] = Buffer.from("tampered").toString("base64");
    expect(() => decryptField(parts.join(":"), key)).toThrow();
  });

  it("produces deterministic SHA-256 hashes for opaque tokens", () => {
    expect(hashOpaqueToken("sample-token")).toBe(hashOpaqueToken("sample-token"));
    expect(hashOpaqueToken("sample-token")).not.toBe(hashOpaqueToken("other-token"));
  });
});

