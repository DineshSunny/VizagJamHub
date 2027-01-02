const crypto = require("crypto");

// ========================================
// DATABASE ENCRYPTION CONFIGURATION
// ========================================

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;

// ========================================
// ENCRYPTION KEY VALIDATION
// ========================================

function getEncryptionKey() {
    const key = process.env.DATABASE_BACKUP_KEY;

    if (!key || !/^[a-fA-F0-9]{64}$/.test(key)) {
        throw new Error(
            "DATABASE_BACKUP_KEY must be a valid 64-character hexadecimal key."
        );
    }

    return Buffer.from(key, "hex");
}

// ========================================
// DATABASE ENCRYPTION
// ========================================

function encryptDatabase(data) {
    const key = getEncryptionKey();
    const iv = crypto.randomBytes(IV_LENGTH);

    const cipher = crypto.createCipheriv(
        ALGORITHM,
        key,
        iv,
        { authTagLength: AUTH_TAG_LENGTH }
    );

    const plaintext = JSON.stringify(data);

    const encrypted = Buffer.concat([
        cipher.update(plaintext, "utf8"),
        cipher.final()
    ]);

    const authTag = cipher.getAuthTag();

    return {
        version: 1,
        algorithm: ALGORITHM,
        iv: iv.toString("base64"),
        authTag: authTag.toString("base64"),
        encryptedData: encrypted.toString("base64")
    };
}

// ========================================
// DATABASE DECRYPTION
// ========================================

function decryptDatabase(backup) {
    if (
        !backup ||
        backup.version !== 1 ||
        backup.algorithm !== ALGORITHM ||
        typeof backup.iv !== "string" ||
        typeof backup.authTag !== "string" ||
        typeof backup.encryptedData !== "string"
    ) {
        throw new Error("Invalid encrypted database format.");
    }

    const key = getEncryptionKey();

    const iv = Buffer.from(backup.iv, "base64");
    const authTag = Buffer.from(backup.authTag, "base64");
    const encryptedData = Buffer.from(
        backup.encryptedData,
        "base64"
    );

    if (
        iv.length !== IV_LENGTH ||
        authTag.length !== AUTH_TAG_LENGTH
    ) {
        throw new Error("Invalid encryption metadata.");
    }

    const decipher = crypto.createDecipheriv(
        ALGORITHM,
        key,
        iv,
        { authTagLength: AUTH_TAG_LENGTH }
    );

    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([
        decipher.update(encryptedData),
        decipher.final()
    ]);

    return JSON.parse(decrypted.toString("utf8"));
}

// ========================================
// MODULE EXPORTS
// ========================================

module.exports = {
    getEncryptionKey,
    encryptDatabase,
    decryptDatabase
};