import { describe, expect, it } from "vitest";
import {
  DEFAULT_KDF_ITERATIONS,
  VaultError,
  b64ToBytes,
  bytesToB64,
  createVault,
  decryptBytes,
  decryptJson,
  encryptBytes,
  encryptJson,
  hybridDecrypt,
  hybridEncrypt,
  unlockVault,
} from "@/lib/crypto/vault";

const FAST = 1_000;

describe("cofre", () => {
  it("mantém o PBKDF2 lento o bastante para produção", () => {
    expect(DEFAULT_KDF_ITERATIONS).toBeGreaterThanOrEqual(100_000);
  });

  it("abre de novo com a mesma frase-senha", async () => {
    const created = await createVault("frase-secreta-123", FAST);
    const unlocked = await unlockVault("frase-secreta-123", created.record);
    const secret = { name: "Ana", notes: "Alergia a esmalte — João" };
    const envelope = await hybridEncrypt(created.keys.publicKey, secret);
    const opened = await hybridDecrypt<typeof secret>(unlocked.privateKey, envelope);
    expect(opened).toEqual(secret);
  });

  it("recusa a frase-senha errada", async () => {
    const created = await createVault("frase-secreta-123", FAST);
    await expect(unlockVault("outra-frase-123", created.record)).rejects.toBeInstanceOf(VaultError);
  });

  it("cifra e abre JSON e bytes", async () => {
    const { keys } = await createVault("frase-secreta-123", FAST);
    const packed = await encryptJson(keys.aesKey, { notes: "ficha" });
    await expect(decryptJson(keys.aesKey, packed.ciphertextB64, packed.ivB64)).resolves.toEqual({
      notes: "ficha",
    });

    const file = new Uint8Array([1, 2, 3, 255, 0]);
    const encrypted = await encryptBytes(keys.aesKey, file);
    const plain = await decryptBytes(keys.aesKey, encrypted.ciphertext, encrypted.ivB64);
    expect(Array.from(plain)).toEqual(Array.from(file));
  });

  it("não repete o ciphertext e detecta adulteração", async () => {
    const { keys } = await createVault("frase-secreta-123", FAST);
    const first = await encryptJson(keys.aesKey, { name: "Ana" });
    const second = await encryptJson(keys.aesKey, { name: "Ana" });
    expect(first.ciphertextB64).not.toBe(second.ciphertextB64);

    const bytes = b64ToBytes(first.ciphertextB64);
    bytes[0] ^= 0xff;
    await expect(
      decryptJson(keys.aesKey, bytesToB64(bytes), first.ivB64),
    ).rejects.toBeInstanceOf(VaultError);
  });

  it("a chave pública não abre o envelope híbrido", async () => {
    const { keys } = await createVault("frase-secreta-123", FAST);
    const envelope = await hybridEncrypt(keys.publicKey, { phone: "11999999999" });
    await expect(hybridDecrypt(keys.publicKey, envelope)).rejects.toBeInstanceOf(VaultError);
  });
});
