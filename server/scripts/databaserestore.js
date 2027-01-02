const path = require("path");

const readline = require("node:readline/promises");

require("dotenv").config({

  path: path.resolve(__dirname, "../../.env")

});

const {

  listRemoteBackups,

  downloadRemoteBackup,

  validateDatabaseBackup,

  restoreDatabaseBackup

} = require("../utils/databaserestore");


/* =================================

   COMMAND LINE ARGUMENTS

================================= */

const command = process.argv[2];

const filename = process.argv[3];


/* =================================

   LIST BACKUPS COMMAND

================================= */

async function handleListCommand() {

  console.log(
    "[Database Restore] Retrieving available backups..."
  );

  const backups = await listRemoteBackups();

  if (backups.length === 0) {

    console.log("No database backups found.");

    return;

  }

  console.table(

    backups.map((backup, index) => ({

      Number: index + 1,

      Filename: backup.filename,

      "Size (KB)": (backup.size / 1024).toFixed(2)

    }))

  );

  console.log(
    `Total available backups: ${backups.length}`
  );

}


/* =================================

   INSPECT BACKUP COMMAND

================================= */

async function handleInspectCommand() {

  if (!filename) {
    throw new Error("Backup filename is required.");
  }

  console.log(
    "[Database Restore] Downloading selected backup..."
  );

  const downloadedBackup =
    await downloadRemoteBackup(filename);

  console.log(
    "[Database Restore] Decrypting and validating backup..."
  );

  const snapshot = validateDatabaseBackup(
    downloadedBackup.encryptedBackup
  );

  console.log("\nBackup Information:");

  console.table({

    Application: snapshot.application,

    Version: snapshot.version,

    SnapshotID: snapshot.snapshotId,

    CreatedAt: snapshot.createdAt,

    Filename: filename,

    DatabaseCount: Object.keys(snapshot.databases).length,

    "Encrypted Size (KB)":
      (downloadedBackup.size / 1024).toFixed(2)

  });

  console.log("\nIncluded Databases:");

  console.table(

    Object.entries(snapshot.databases).map(
      ([database, record]) => ({

        Database: database,

        Path: record.path,

        Validation: "PASSED"

      })
    )

  );

  console.log(
    "[Database Restore] Backup validation successful"
  );

}

/* =================================

   RESTORE BACKUP COMMAND

================================= */

async function handleRestoreCommand() {

  if (!filename) {
    throw new Error("Backup filename is required.");
  }

  if (!process.stdin.isTTY) {
    throw new Error("Interactive terminal required.");
  }

  console.log("\n=================================");
  console.log(" DATABASE RESTORATION WARNING");
  console.log("=================================\n");

  console.log(`Selected backup: ${filename}`);

  console.log(
    "All seven current database files will be replaced."
  );

  console.log(
    "An encrypted safety backup will be created first."
  );

  console.log(
    "The application server and all database writers must be stopped."
  );

  const terminal = readline.createInterface({

    input: process.stdin,

    output: process.stdout

  });

  try {

    const serverConfirmation = await terminal.question(
      "\nType SERVER_STOPPED to confirm all database writers are stopped: "
    );

    if (serverConfirmation.trim() !== "SERVER_STOPPED") {

      console.log("Restoration cancelled.");

      return;

    }

    const confirmation = await terminal.question(
      "\nType RESTORE_DATABASE to proceed: "
    );

    if (confirmation.trim() !== "RESTORE_DATABASE") {

      console.log("Restoration cancelled.");

      return;

    }

    const result = await restoreDatabaseBackup(
      filename,
      confirmation.trim()
    );

    console.log("\nRestoration Results:");

    console.table(result);

    console.log(
      "\n[Database Restore] Database restoration completed."
    );

  } finally {

    terminal.close();

  }

}


/* =================================

   COMMAND EXECUTION

================================= */

async function main() {

  switch (command) {

    case "list":

      await handleListCommand();

      break;

    case "inspect":

      await handleInspectCommand();

      break;

    case "restore":

      await handleRestoreCommand();

      break;

    default:

      console.log("\nVizag JamHub Database Restoration");

      console.log("\nAvailable commands:\n");

      console.log(
        "node server/scripts/databaserestore.js list"
      );

      console.log(
        "node server/scripts/databaserestore.js inspect <filename>"
      );

      console.log(
        "node server/scripts/databaserestore.js restore <filename>"
      );

      if (command) {
        process.exitCode = 1;
      }

      break;

  }

}


/* =================================

   ERROR HANDLING

================================= */

main().catch(error => {

  console.error(
    "[Database Restore] Error:",
    error.message
  );

  process.exitCode = 1;

});