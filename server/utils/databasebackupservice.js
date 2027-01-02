const crypto = require("crypto");

const {
    databaseEvents
} = require("./databasesync");

const fs = require("fs");

const {
    DATABASE_FILES,
    createDatabaseSnapshot,
    createLocalBackup,
    uploadBackupToGitHub,
    recoverLocalBackups
} = require("./databasebackup");

const {
    decryptDatabase
} = require("./databaseencryption");

// ========================================
// BACKUP SERVICE CONFIGURATION
// ========================================

const BACKUP_DELAY = 3000;
const INITIAL_RETRY_DELAY = 5000;
const MAX_RETRY_DELAY = 300000;

// ========================================
// BACKUP SERVICE STATE
// ========================================

let backupServiceStarted = false;
let backupInProgress = false;
let backupPending = false;
let backupTimer = null;
let lastBackupHash = null;
let retryCount = 0;
let pendingUpload = null;
let pendingUploadHash = null;
let recoveryQueue = [];

// ========================================
// DATABASE CONTENT HASH
// ========================================

function getDatabaseHash(snapshot) {
    return crypto
        .createHash("sha256")
        .update(JSON.stringify(snapshot.databases))
        .digest("hex");
}

// ========================================
// BACKUP QUEUE PROCESSOR
// ========================================

async function processBackupQueue() {
    if (
        !backupServiceStarted ||
        backupInProgress ||
        !backupPending
    ) {
        return;
    }

    backupInProgress = true;
    backupPending = false;

    try {
        if (!pendingUpload && recoveryQueue.length > 0) {
    const recoveredBackup = recoveryQueue[0];

    const encrypted = JSON.parse(
        fs.readFileSync(
            recoveredBackup.backupPath,
            "utf8"
        )
    );

    const recoveredSnapshot = decryptDatabase(encrypted);

    pendingUploadHash = getDatabaseHash(recoveredSnapshot);
    pendingUpload = recoveredBackup;

    recoveryQueue.shift();

    console.log(
        "[Database Backup] Recovered backup queued for upload"
    );
}

if (!pendingUpload) {
            const snapshot = createDatabaseSnapshot();
            const currentHash = getDatabaseHash(snapshot);

            if (currentHash === lastBackupHash) {
                console.log(
                    "[Database Backup] Duplicate backup skipped"
                );

                return;
            }

            pendingUpload = createLocalBackup();
            pendingUploadHash = currentHash;

            console.log(
                "[Database Backup] Local encrypted backup created"
            );
        }

        await uploadBackupToGitHub(pendingUpload);

        lastBackupHash = pendingUploadHash;

        pendingUpload = null;
        pendingUploadHash = null;
        retryCount = 0;

        console.log(
            "[Database Backup] GitHub upload successful"
        );

        const latestSnapshot = createDatabaseSnapshot();

        if (
    recoveryQueue.length > 0 ||
    getDatabaseHash(latestSnapshot) !== lastBackupHash
) {
    backupPending = true;
}

    } catch (error) {
        retryCount++;
        backupPending = true;

        console.error(
            `[Database Backup] Attempt ${retryCount} failed:`,
            error.message
        );

        console.log(
            "[Database Backup] Automatic retry scheduled"
        );

    } finally {
        backupInProgress = false;
    }
}


// ========================================
// SCHEDULE BACKUP
// ========================================

function scheduleBackup() {
    if (!backupServiceStarted) {
        return;
    }

    backupPending = true;

    if (backupTimer) {
        if (retryCount > 0) {
            return;
        }

        clearTimeout(backupTimer);
    }

    const delay = retryCount > 0
        ? Math.min(
            INITIAL_RETRY_DELAY *
            Math.pow(2, retryCount - 1),
            MAX_RETRY_DELAY
        )
        : BACKUP_DELAY;

    backupTimer = setTimeout(async () => {
        backupTimer = null;

        await processBackupQueue();

        if (
            backupPending &&
            backupServiceStarted &&
            !backupTimer
        ) {
            scheduleBackup();
        }
    }, delay);
}


// ========================================
// DATABASE CHANGE HANDLER
// ========================================

function handleDatabaseChange(event) {
    if (
        !event ||
        !Object.hasOwn(DATABASE_FILES, event.database)
    ) {
        return;
    }

    console.log(
        `[Database Backup] Change detected: ${event.database}`
    );

    scheduleBackup();
}

// ========================================
// START BACKUP SERVICE
// ========================================

function startDatabaseBackupService() {
    if (backupServiceStarted) {
        return;
    }

    recoveryQueue = recoverLocalBackups();

    backupServiceStarted = true;

    databaseEvents.on(
        "database-change",
        handleDatabaseChange
    );

    console.log("[Database Backup] Service started");

    console.log(
        `[Database Backup] ${recoveryQueue.length} local backups discovered`
    );

    scheduleBackup();
}

// ========================================
// STOP BACKUP SERVICE
// ========================================

function stopDatabaseBackupService() {
    databaseEvents.removeListener(
        "database-change",
        handleDatabaseChange
    );

    if (backupTimer) {
        clearTimeout(backupTimer);
        backupTimer = null;
    }

    backupServiceStarted = false;
    backupPending = false;
}

// ========================================
// BACKUP SERVICE STATUS
// ========================================

function getBackupServiceStatus() {
    return {
        started: backupServiceStarted,
        inProgress: backupInProgress,
        pending: backupPending,
        scheduled: backupTimer !== null,
retryCount,
pendingUpload: pendingUpload !== null,
recoveredBackups: recoveryQueue.length
    };
}

// ========================================
// MODULE EXPORTS
// ========================================

module.exports = {
    startDatabaseBackupService,
    stopDatabaseBackupService,
    getBackupServiceStatus
};