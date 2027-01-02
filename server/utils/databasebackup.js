const fs = require("fs");
const path = require("path");
const os = require("os");
const crypto = require("crypto");

const {
    encryptDatabase,
    decryptDatabase
} = require("./databaseencryption");

// ========================================
// BACKUP CONFIGURATION
// ========================================

const PROJECT_ROOT = path.resolve(__dirname, "../..");

const BACKUP_DIRECTORY = path.join(
    os.homedir(),
    "vizagjamhub-backups"
);

const BACKUP_REPOSITORY = {
    owner: "DineshSunny",
    repo: "VizagJamHub-Database-Backup"
};

// ========================================
// DATABASE FILE CONFIGURATION
// ========================================

const DATABASE_FILES = {
    shows: "database/admin/shows/shows.json",
    tickets: "database/admin/tickets/tickets.json",
    bookings: "database/admin/shows/bookings.json",
    connections: "database/admin/shows/connections.json",
    enrollments: "database/academy/enrollments.json",
    guitarstudents: "database/academy/guitarstudents.json",
    teachers: "database/academy/teachers.json"
};

// ========================================
// DATABASE SNAPSHOT CREATION
// ========================================

function createDatabaseSnapshot() {
    const snapshot = {
        version: 1,
        snapshotId: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        application: "VizagJamHub",
        databases: {}
    };

    for (const [name, relativePath] of Object.entries(DATABASE_FILES)) {
        const filePath = path.join(PROJECT_ROOT, relativePath);

        if (!fs.existsSync(filePath)) {
            throw new Error(`Database file missing: ${name}`);
        }

        const content = fs.readFileSync(filePath, "utf8");

        let data;

        try {
            data = JSON.parse(content);
        } catch {
            throw new Error(`Invalid database JSON: ${name}`);
        }

        snapshot.databases[name] = {
            path: relativePath,
            data
        };
    }

    return snapshot;
}

// ========================================
// LOCAL ENCRYPTED BACKUP STORAGE
// ========================================

function createLocalBackup() {
    fs.mkdirSync(BACKUP_DIRECTORY, {
        recursive: true,
        mode: 0o700
    });

    fs.chmodSync(BACKUP_DIRECTORY, 0o700);

    const snapshot = createDatabaseSnapshot();
    const encrypted = encryptDatabase(snapshot);

    const timestamp = snapshot.createdAt.replace(/[:.]/g, "-");

    const filename =
        `vizagjamhub-${timestamp}-${snapshot.snapshotId}.enc.json`;

    const backupPath = path.join(
        BACKUP_DIRECTORY,
        filename
    );

    const temporaryPath = `${backupPath}.tmp`;

    try {
        fs.writeFileSync(
            temporaryPath,
            JSON.stringify(encrypted, null, 2),
            {
                encoding: "utf8",
                mode: 0o600,
                flag: "wx"
            }
        );

        fs.renameSync(temporaryPath, backupPath);
    } catch (error) {
        if (fs.existsSync(temporaryPath)) {
            fs.unlinkSync(temporaryPath);
        }

        throw error;
    }

    return {
        snapshotId: snapshot.snapshotId,
        createdAt: snapshot.createdAt,
        filename,
        backupPath,
        databaseCount: Object.keys(snapshot.databases).length,
        size: fs.statSync(backupPath).size
    };
}

// ========================================
// GITHUB BACKUP UPLOAD
// ========================================

async function uploadBackupToGitHub(backup) {
    const token = process.env.DATABASE_BACKUP_TOKEN;

    if (!token || !token.trim()) {
        throw new Error("DATABASE_BACKUP_TOKEN is missing.");
    }

    const { owner, repo } = BACKUP_REPOSITORY;

    const headers = {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json"
    };

    const repositoryURL =
        `https://api.github.com/repos/${owner}/${repo}`;

    // Verify that the destination repository is private.

    const repositoryResponse = await fetch(repositoryURL, {
        headers,
        signal: AbortSignal.timeout(30000)
    });

    if (!repositoryResponse.ok) {
        throw new Error(
            `GitHub repository verification failed: ${repositoryResponse.status}`
        );
    }

    const repository = await repositoryResponse.json();

    if (repository.private !== true) {
        throw new Error(
            "Backup upload refused: repository is not private."
        );
    }

    // Read and verify the encrypted backup.

    const backupContent = fs.readFileSync(backup.backupPath);

    const encrypted = JSON.parse(
        backupContent.toString("utf8")
    );

    const restored = decryptDatabase(encrypted);

    if (
        restored.application !== "VizagJamHub" ||
        restored.snapshotId !== backup.snapshotId
    ) {
        throw new Error("Backup validation failed.");
    }

    const remotePath = `backups/${backup.filename}`;

    const uploadURL =
    `${repositoryURL}/contents/${remotePath}`;

// Check whether this exact backup already exists.

const existingResponse = await fetch(uploadURL, {
    method: "GET",
    headers,
    signal: AbortSignal.timeout(30000)
});

if (existingResponse.ok) {
    const existingFile = await existingResponse.json();

    if (existingFile.encoding !== "base64") {
        throw new Error(
            "Unable to verify existing remote backup."
        );
    }

    const existingContent = Buffer.from(
        existingFile.content,
        "base64"
    );

    if (!existingContent.equals(backupContent)) {
        throw new Error(
            "Remote backup conflict: file content differs."
        );
    }

    console.log(
        "[Database Backup] Existing remote backup verified"
    );

    return {
        success: true,
        alreadyUploaded: true,
        filename: backup.filename,
        remotePath,
        commitSha: null
    };
}

if (existingResponse.status !== 404) {
    throw new Error(
        `Remote backup verification failed: ${existingResponse.status}`
    );
}

const response = await fetch(uploadURL, {
        method: "PUT",
        headers,
        signal: AbortSignal.timeout(60000),
        body: JSON.stringify({
            message: `Encrypted database backup: ${backup.createdAt}`,
            content: backupContent.toString("base64")
        })
    });

    if (!response.ok) {
        throw new Error(
            `GitHub backup upload failed: ${response.status}`
        );
    }

    const result = await response.json();

    return {
        success: true,
        filename: backup.filename,
        remotePath,
        commitSha: result.commit.sha
    };
}


// ========================================
// RECOVER LOCAL ENCRYPTED BACKUPS
// ========================================

function recoverLocalBackups() {
    if (!fs.existsSync(BACKUP_DIRECTORY)) {
        return [];
    }

    const backups = [];

    const files = fs.readdirSync(BACKUP_DIRECTORY)
        .filter(filename =>
            filename.startsWith("vizagjamhub-") &&
            filename.endsWith(".enc.json")
        )
        .sort();

    for (const filename of files) {
        const backupPath = path.join(
            BACKUP_DIRECTORY,
            filename
        );

        try {
            const encrypted = JSON.parse(
                fs.readFileSync(backupPath, "utf8")
            );

            const snapshot = decryptDatabase(encrypted);

            if (
                snapshot.application !== "VizagJamHub" ||
                snapshot.version !== 1 ||
                !snapshot.snapshotId ||
                !snapshot.createdAt ||
                !snapshot.databases
            ) {
                throw new Error("Invalid backup snapshot.");
            }

            backups.push({
                filename,
                backupPath,
                snapshotId: snapshot.snapshotId,
                createdAt: snapshot.createdAt,
                databaseCount:
                    Object.keys(snapshot.databases).length,
                size: fs.statSync(backupPath).size
            });

        } catch {
            console.error(
                `[Database Backup] Unable to recover: ${filename}`
            );
        }
    }

    return backups;
}


// ========================================
// MODULE EXPORTS
// ========================================

module.exports = {
    PROJECT_ROOT,
    BACKUP_DIRECTORY,
    BACKUP_REPOSITORY,
    DATABASE_FILES,
    createDatabaseSnapshot,
    createLocalBackup,
    uploadBackupToGitHub,
    recoverLocalBackups
};