import crypto from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;

/**
 * Create a 32-byte secret key from the environment settings.
 */
const getEncryptionKey = () => {
    const rawKey = process.env.ENCRYPTION_KEY || process.env.JWT_ACCESS_SECRET;
    if (!rawKey) {
        throw new Error("ENCRYPTION_KEY must be configured in environment variables");
    }
    return crypto.createHash("sha256").update(rawKey).digest();
};

/**
 * Lock (encrypt) sensitive passwords or tokens before saving them to the database.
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
 * Unlock (decrypt) saved passwords or tokens when the app needs to send mail.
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
 * Turn a refresh token into a secure one-way code before saving it in the database.
 */
export const hashToken = (token) => {
    return crypto.createHash("sha256").update(token).digest("hex");
};
