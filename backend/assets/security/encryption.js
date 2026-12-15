import crypto from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;

/**
 * Derive a 32-byte encryption key from ENCRYPTION_KEY (or JWT_ACCESS_SECRET fallback in dev).
 */
const getEncryptionKey = () => {
    const rawKey = process.env.ENCRYPTION_KEY || process.env.JWT_ACCESS_SECRET;
    if (!rawKey) {
        throw new Error("ENCRYPTION_KEY must be configured in environment variables");
    }
    return crypto.createHash("sha256").update(rawKey).digest();
};

/**
 * Encrypt sensitive credentials (e.g., SMTP/IMAP App Passwords, OAuth tokens) using AES-256-GCM.
 */
export const encryptSecret = (plainText) => {
    if (!plainText) return null;
    const key = getEncryptionKey();
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

    const encrypted = Buffer.concat([cipher.update(plainText, "utf8"), cipher.final()]);
    const authTag = cipher.getAuthTag();

    return `${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`;
};

/**
 * Decrypt AES-256-GCM encrypted credentials.
 */
export const decryptSecret = (cipherText) => {
    if (!cipherText) return null;
    const parts = cipherText.split(":");
    if (parts.length !== 3) {
        throw new Error("Invalid encrypted payload format");
    }

    const [ivHex, authTagHex, encryptedHex] = parts;
    const key = getEncryptionKey();
    const decipher = crypto.createDecipheriv(ALGORITHM, key, Buffer.from(ivHex, "hex"));
    decipher.setAuthTag(Buffer.from(authTagHex, "hex"));

    const decrypted = Buffer.concat([
        decipher.update(Buffer.from(encryptedHex, "hex")),
        decipher.final()
    ]);

    return decrypted.toString("utf8");
};

/**
 * Hash opaque tokens (like refresh tokens) with SHA-256 before storing in DB.
 */
export const hashToken = (token) => {
    return crypto.createHash("sha256").update(token).digest("hex");
};
