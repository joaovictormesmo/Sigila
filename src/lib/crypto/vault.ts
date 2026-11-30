/**
 * Cofre do Sigila.
 *
 * A frase-senha vira uma chave AES no navegador (PBKDF2). Com ela cifrarmos
 * a chave privada RSA. O servidor só guarda:
 *   - o sal e os parâmetros do PBKDF2
 *   - a chave pública (para a página de agendamento cifrar o contato)
 *   - a chave privada já cifrada
 *   - o texto cifrado das fichas e das fotos
 *
 * A frase-senha nunca é enviada. Se a pessoa perder a frase, não existe
 * "esqueci minha senha": nem o João, nem o Supabase, nem a gente consegue
 * abrir as fichas. A senha de login é outra coisa e só entra na conta.
 *
 * A chave fica só na memória da aba. Atualizar a página pede a frase de novo.
 * Isso é de propósito: não gravamos a chave em localStorage.
 */

export const VAULT_KDF = "PBKDF2-SHA-256" as const;

/** 210 mil voltas. Mais voltas = mais difícil de adivinhar e mais lento para abrir. */
export const DEFAULT_KDF_ITERATIONS = 210_000;

const AES = "AES-GCM";
const RSA = "RSA-OAEP";

export class VaultError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "VaultError";
  }
}

export type VaultRecord = {
  kdf: typeof VAULT_KDF;
  saltB64: string;
  iterations: number;
  publicKeySpkiB64: string;
  encryptedPrivateKeyB64: string;
  privateKeyIvB64: string;
};

export type UnlockedVault = {
  aesKey: CryptoKey;
  privateKey: CryptoKey;
  publicKey: CryptoKey;
};

export type HybridEnvelope = {
  scheme: "hybrid-rsa-oaep-aes-gcm";
  ciphertextB64: string;
  ivB64: string;
  wrappedKeyB64: string;
};

export function bytesToB64(bytes: Uint8Array): string {
  // Monta a string em pedaços: o spread de um arquivo grande estoura a pilha.
  let binary = "";
  const chunk = 0x8000;
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunk));
  }
  return btoa(binary);
}

export function b64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

/** Cópia com ArrayBuffer "limpo". O TypeScript 5.9 reclama de alguns Uint8Array no Web Crypto. */
function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

async function importPassphrase(passphrase: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
}

export async function deriveAesKey(
  passphrase: string,
  salt: Uint8Array,
  iterations: number,
): Promise<CryptoKey> {
  const base = await importPassphrase(passphrase);
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: toArrayBuffer(salt),
      iterations,
      hash: "SHA-256",
    },
    base,
    { name: AES, length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export async function encryptBytes(
  key: CryptoKey,
  plain: Uint8Array,
): Promise<{ ciphertext: Uint8Array; ivB64: string }> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt(
    { name: AES, iv: toArrayBuffer(iv) },
    key,
    toArrayBuffer(plain),
  );
  return { ciphertext: new Uint8Array(cipher), ivB64: bytesToB64(iv) };
}

export async function decryptBytes(
  key: CryptoKey,
  ciphertext: Uint8Array,
  ivB64: string,
): Promise<Uint8Array> {
  const plain = await crypto.subtle.decrypt(
    { name: AES, iv: toArrayBuffer(b64ToBytes(ivB64)) },
    key,
    toArrayBuffer(ciphertext),
  );
  return new Uint8Array(plain);
}

export async function encryptJson(
  key: CryptoKey,
  value: unknown,
): Promise<{ ciphertextB64: string; ivB64: string }> {
  const encoded = new TextEncoder().encode(JSON.stringify(value));
  const encrypted = await encryptBytes(key, encoded);
  return { ciphertextB64: bytesToB64(encrypted.ciphertext), ivB64: encrypted.ivB64 };
}

export async function decryptJson<T>(
  key: CryptoKey,
  ciphertextB64: string,
  ivB64: string,
): Promise<T> {
  try {
    const plain = await decryptBytes(key, b64ToBytes(ciphertextB64), ivB64);
    return JSON.parse(new TextDecoder().decode(plain)) as T;
  } catch (error) {
    if (error instanceof VaultError) throw error;
    throw new VaultError("Não foi possível abrir este dado. A frase-senha pode estar errada.");
  }
}

async function generateRsaPair(): Promise<CryptoKeyPair> {
  return crypto.subtle.generateKey(
    {
      name: RSA,
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: "SHA-256",
    },
    true,
    ["encrypt", "decrypt"],
  );
}

async function importPrivateKey(pkcs8: Uint8Array): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "pkcs8",
    toArrayBuffer(pkcs8),
    { name: RSA, hash: "SHA-256" },
    false,
    ["decrypt"],
  );
}

export async function importPublicKeyFromSpkiB64(spkiB64: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "spki",
    toArrayBuffer(b64ToBytes(spkiB64)),
    { name: RSA, hash: "SHA-256" },
    true,
    ["encrypt"],
  );
}

export async function createVault(
  passphrase: string,
  iterations = DEFAULT_KDF_ITERATIONS,
): Promise<{ record: VaultRecord; keys: UnlockedVault }> {
  if (passphrase.trim().length < 10) {
    throw new VaultError("Use pelo menos 10 caracteres na frase-senha.");
  }
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const aesKey = await deriveAesKey(passphrase, salt, iterations);
  const pair = await generateRsaPair();
  const pkcs8 = new Uint8Array(await crypto.subtle.exportKey("pkcs8", pair.privateKey));
  const encryptedPrivate = await encryptBytes(aesKey, pkcs8);
  pkcs8.fill(0);
  const spki = new Uint8Array(await crypto.subtle.exportKey("spki", pair.publicKey));
  const privateKey = await importPrivateKey(
    await decryptBytes(aesKey, encryptedPrivate.ciphertext, encryptedPrivate.ivB64),
  );
  const record: VaultRecord = {
    kdf: VAULT_KDF,
    saltB64: bytesToB64(salt),
    iterations,
    publicKeySpkiB64: bytesToB64(spki),
    encryptedPrivateKeyB64: bytesToB64(encryptedPrivate.ciphertext),
    privateKeyIvB64: encryptedPrivate.ivB64,
  };
  return {
    record,
    keys: { aesKey, privateKey, publicKey: pair.publicKey },
  };
}

export async function unlockVault(
  passphrase: string,
  record: VaultRecord,
): Promise<UnlockedVault> {
  const aesKey = await deriveAesKey(passphrase, b64ToBytes(record.saltB64), record.iterations);
  let pkcs8: Uint8Array;
  try {
    pkcs8 = await decryptBytes(
      aesKey,
      b64ToBytes(record.encryptedPrivateKeyB64),
      record.privateKeyIvB64,
    );
  } catch {
    throw new VaultError(
      "Frase-senha incorreta. Sem ela o Sigila não abre as fichas — e não existe recuperação.",
    );
  }
  const privateKey = await importPrivateKey(pkcs8);
  pkcs8.fill(0);
  const publicKey = await importPublicKeyFromSpkiB64(record.publicKeySpkiB64);
  return { aesKey, privateKey, publicKey };
}

/**
 * A página pública não tem a frase-senha. Ela cifra o contato com a chave
 * pública (RSA). RSA só cabe um bloco pequeno, então o contato vai em AES
 * e só a chave AES é embrulhada com RSA. Isso se chama criptografia híbrida.
 */
export async function hybridEncrypt(
  publicKey: CryptoKey,
  value: unknown,
): Promise<HybridEnvelope> {
  const dek = await crypto.subtle.generateKey({ name: AES, length: 256 }, true, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plaintext = new TextEncoder().encode(JSON.stringify(value));
  const ciphertext = await crypto.subtle.encrypt(
    { name: AES, iv: toArrayBuffer(iv) },
    dek,
    plaintext,
  );
  const rawDek = new Uint8Array(await crypto.subtle.exportKey("raw", dek));
  const wrapped = await crypto.subtle.encrypt({ name: RSA }, publicKey, rawDek);
  rawDek.fill(0);
  return {
    scheme: "hybrid-rsa-oaep-aes-gcm",
    ciphertextB64: bytesToB64(new Uint8Array(ciphertext)),
    ivB64: bytesToB64(iv),
    wrappedKeyB64: bytesToB64(new Uint8Array(wrapped)),
  };
}

export async function hybridDecrypt<T>(
  privateKey: CryptoKey,
  envelope: Pick<HybridEnvelope, "ciphertextB64" | "ivB64" | "wrappedKeyB64">,
): Promise<T> {
  try {
    const rawDek = await crypto.subtle.decrypt(
      { name: RSA },
      privateKey,
      toArrayBuffer(b64ToBytes(envelope.wrappedKeyB64)),
    );
    const dek = await crypto.subtle.importKey("raw", rawDek, { name: AES }, false, ["decrypt"]);
    const plain = await crypto.subtle.decrypt(
      { name: AES, iv: toArrayBuffer(b64ToBytes(envelope.ivB64)) },
      dek,
      toArrayBuffer(b64ToBytes(envelope.ciphertextB64)),
    );
    return JSON.parse(new TextDecoder().decode(plain)) as T;
  } catch (error) {
    if (error instanceof VaultError) throw error;
    throw new VaultError("Não foi possível abrir o contato deste agendamento.");
  }
}
