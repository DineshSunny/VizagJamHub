const fs = require("fs");

const path = require("path");

const crypto = require("crypto");

const {
  PROJECT_ROOT,
  BACKUP_DIRECTORY,
  BACKUP_REPOSITORY,
  DATABASE_FILES,
  createLocalBackup,
  uploadBackupToGitHub
} = require("./databasebackup");
const {
  decryptDatabase
} = require("./databaseencryption");


/* =================================

   LIST REMOTE DATABASE BACKUPS

================================= */

async function listRemoteBackups() {

  const token = process.env.DATABASE_BACKUP_TOKEN;

  if (!token) {
    throw new Error("Database backup token is missing.");
  }

  const repositoryURL =
    `https://api.github.com/repos/${BACKUP_REPOSITORY.owner}/${BACKUP_REPOSITORY.repo}`;

  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28"
  };

  const repositoryResponse = await fetch(repositoryURL, {
    headers,
    signal: AbortSignal.timeout(30000)
  });

  if (!repositoryResponse.ok) {
    throw new Error(
      `Repository verification failed: ${repositoryResponse.status}`
    );
  }

  const repository = await repositoryResponse.json();

  if (repository.private !== true) {
    throw new Error("Backup repository must be private.");
  }

  const response = await fetch(
    `${repositoryURL}/contents/backups`,
    {
      headers,
      signal: AbortSignal.timeout(30000)
    }
  );

  if (!response.ok) {
    throw new Error(
      `Unable to retrieve backups: ${response.status}`
    );
  }

  const files = await response.json();

  if (!Array.isArray(files)) {
    throw new Error("Invalid backup directory response.");
  }

  return files
    .filter(file =>
      file.type === "file" &&
      file.name.startsWith("vizagjamhub-") &&
      file.name.endsWith(".enc.json")
    )
    .map(file => ({
      filename: file.name,
      remotePath: file.path,
      size: file.size,
      sha: file.sha
    }))
    .sort((a, b) =>
      b.filename.localeCompare(a.filename)
    );

}


/* =================================

   DOWNLOAD REMOTE DATABASE BACKUP

================================= */

async function downloadRemoteBackup(filename) {

  if (
    typeof filename !== "string" ||
    !/^vizagjamhub-[a-zA-Z0-9-]+\.enc\.json$/.test(filename)
  ) {
    throw new Error("Invalid backup filename.");
  }

  const token = process.env.DATABASE_BACKUP_TOKEN;

  if (!token) {
    throw new Error("Database backup token is missing.");
  }

  const backups = await listRemoteBackups();

  const selectedBackup = backups.find(
    backup => backup.filename === filename
  );

  if (!selectedBackup) {
    throw new Error("Selected backup was not found.");
  }

  const repositoryURL =
    `https://api.github.com/repos/${BACKUP_REPOSITORY.owner}/${BACKUP_REPOSITORY.repo}`;

  const response = await fetch(
    `${repositoryURL}/git/blobs/${selectedBackup.sha}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28"
      },
      signal: AbortSignal.timeout(60000)
    }
  );

  if (!response.ok) {
    throw new Error(
      `Backup download failed: ${response.status}`
    );
  }

  const file = await response.json();

  if (
    file.encoding !== "base64" ||
    typeof file.content !== "string" ||
    file.sha !== selectedBackup.sha
  ) {
    throw new Error("Invalid backup file content.");
  }

  const backupContent = Buffer.from(
    file.content,
    "base64"
  );

  if (backupContent.length !== selectedBackup.size) {
    throw new Error("Backup file size mismatch.");
  }

  const encryptedBackup = JSON.parse(
    backupContent.toString("utf8")
  );

  return {
    filename,
    size: backupContent.length,
    encryptedBackup
  };

}


/* =================================

   DECRYPT AND VALIDATE BACKUP

================================= */

function validateDatabaseBackup(encryptedBackup) {

  const snapshot = decryptDatabase(encryptedBackup);

  if (
    !snapshot ||
    snapshot.version !== 1 ||
    snapshot.application !== "VizagJamHub" ||
    typeof snapshot.snapshotId !== "string" ||
    !snapshot.snapshotId ||
    typeof snapshot.createdAt !== "string" ||
    !Number.isFinite(Date.parse(snapshot.createdAt))
  ) {
    throw new Error("Invalid backup snapshot metadata.");
  }

  if (
    !snapshot.databases ||
    typeof snapshot.databases !== "object" ||
    Array.isArray(snapshot.databases)
  ) {
    throw new Error("Invalid database snapshot.");
  }

  const expectedDatabases = Object.keys(DATABASE_FILES);

  const actualDatabases = Object.keys(snapshot.databases);

  if (actualDatabases.length !== expectedDatabases.length) {
    throw new Error("Database count mismatch.");
  }

  for (const database of expectedDatabases) {

    if (!Object.hasOwn(snapshot.databases, database)) {
      throw new Error(`Missing database: ${database}`);
    }

    const record = snapshot.databases[database];

    if (
      !record ||
      record.path !== DATABASE_FILES[database]
    ) {
      throw new Error(`Invalid database path: ${database}`);
    }

    if (!Object.hasOwn(record, "data")) {
      throw new Error(`Missing database data: ${database}`);
    }

    if (
      record.data === null ||
      typeof record.data !== "object"
    ) {
      throw new Error(`Invalid database data: ${database}`);
    }

  }

  return snapshot;

}

/* =================================

   PRE-RESTORATION SAFETY BACKUP

================================= */

async function createRestorationSafetyBackup() {

  console.log(
    "[Database Restore] Creating safety backup"
  );

  const backup = createLocalBackup();

  console.log(
    "[Database Restore] Local safety backup created"
  );

  const uploadResult = await uploadBackupToGitHub(backup);

  if (!uploadResult || uploadResult.success !== true) {

    throw new Error(
      "Safety backup upload failed. Restoration aborted."
    );

  }

  console.log(
    "[Database Restore] Remote safety backup verified"
  );

  return {
    filename: backup.filename,
    backupPath: backup.backupPath,
    snapshotId: backup.snapshotId,
    createdAt: backup.createdAt,
    databaseCount: backup.databaseCount,
    commitSha: uploadResult.commitSha
  };

}


/* =================================

   RESTORE DATABASE FILES

================================= */

async function restoreDatabaseBackup(filename, confirmation) {

  if (confirmation !== "RESTORE_DATABASE") {
    throw new Error("Restoration confirmation required.");
  }

  const downloadedBackup =
    await downloadRemoteBackup(filename);

  const snapshot = validateDatabaseBackup(
    downloadedBackup.encryptedBackup
  );

  const safetyBackup =
    await createRestorationSafetyBackup();

  const stagedFiles = [];
  const restoredFiles = [];

  try {

    for (const [database, relativePath] of
      Object.entries(DATABASE_FILES)) {

      const targetPath = path.join(
        PROJECT_ROOT,
        relativePath
      );

      const temporaryPath =
        `${targetPath}.${crypto.randomUUID()}.restore.tmp`;

      const originalContent =
        fs.readFileSync(targetPath);

      const restoredContent = JSON.stringify(
        snapshot.databases[database].data,
        null,
        2
      );

      const stagedFile = {
        database,
        targetPath,
        temporaryPath,
        originalContent,
        restoredContent
      };

      stagedFiles.push(stagedFile);

      fs.writeFileSync(
        temporaryPath,
        restoredContent,
        {
          mode: 0o600,
          flag: "wx"
        }
      );

      JSON.parse(
        fs.readFileSync(temporaryPath, "utf8")
      );

    }

    for (const file of stagedFiles) {

      fs.renameSync(
        file.temporaryPath,
        file.targetPath
      );

      restoredFiles.push(file);

    }

    for (const file of restoredFiles) {

      const actualContent = fs.readFileSync(
        file.targetPath,
        "utf8"
      );

      if (actualContent !== file.restoredContent) {
        throw new Error(
          `Restoration verification failed: ${file.database}`
        );
      }

    }

    console.log(
      "[Database Restore] Restoration successful"
    );

    return {
      success: true,
      restoredFrom: filename,
      snapshotId: snapshot.snapshotId,
      createdAt: snapshot.createdAt,
      databaseCount: restoredFiles.length,
      safetyBackup: safetyBackup.filename
    };

  } catch (error) {

    console.error(
      "[Database Restore] Restoration failed:",
      error.message
    );

    const rollbackFailures = [];

    for (const file of restoredFiles.reverse()) {

      const rollbackPath =
        `${file.targetPath}.${crypto.randomUUID()}.rollback.tmp`;

      try {

        fs.writeFileSync(
          rollbackPath,
          file.originalContent,
          {
            mode: 0o600,
            flag: "wx"
          }
        );

        fs.renameSync(
          rollbackPath,
          file.targetPath
        );

      } catch (rollbackError) {

        rollbackFailures.push(file.database);

        console.error(
          "[Database Restore] Rollback failed:",
          file.database
        );

      } finally {

        if (fs.existsSync(rollbackPath)) {
          fs.unlinkSync(rollbackPath);
        }

      }

    }

    if (rollbackFailures.length > 0) {

      throw new Error(
        `Rollback incomplete. Recover using safety backup: ${safetyBackup.filename}`
      );

    }

    throw error;

  } finally {

    for (const file of stagedFiles) {

      if (fs.existsSync(file.temporaryPath)) {
        fs.unlinkSync(file.temporaryPath);
      }

    }

  }

}


/* =================================

   MODULE EXPORTS

================================= */

module.exports = {

  listRemoteBackups,

  downloadRemoteBackup,

  validateDatabaseBackup,

  createRestorationSafetyBackup,

  restoreDatabaseBackup

};