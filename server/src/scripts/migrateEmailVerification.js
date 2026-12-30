import "dotenv/config";
import mongoose from "mongoose";
import connectDB, { DEV_DB } from "../config/db.js";

async function migrate() {
  const args = process.argv.slice(2);
  if (args.length > 1 || ![undefined, "--dry-run", "--apply"].includes(args[0])) {
    throw new TypeError("Use --dry-run or --apply");
  }
  if (process.env.NODE_ENV !== "development" || DEV_DB !== "flowpilot_dev") {
    throw new Error("Migration requires development and flowpilot_dev");
  }

  await connectDB();
  const db = mongoose.connection.db;
  if (db.databaseName !== DEV_DB) throw new Error("Unexpected database");

  // Avoid model defaults, index creation and timestamp changes.
  const users = db.collection("users");
  const missing = { emailVerificationStatus: { $exists: false } };
  const count = await users.countDocuments(missing);
  console.log("Users missing verification status:", count);
  if (args[0] !== "--apply") {
    console.log("Dry run only. No records changed.");
    return;
  }

  const result = await users.updateMany(missing, {
    $set: { emailVerificationStatus: "legacy" },
  });
  console.log("Migrated users:", result.modifiedCount);
  if (await users.countDocuments(missing)) {
    throw new Error("Records still missing verification status");
  }
}

try {
  await migrate();
} catch (error) {
  // Driver errors can include connection details.
  console.error("Migration failed. Check development mode, flowpilot_dev,",
    "connectivity and arguments (--dry-run or --apply).", error.name);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
