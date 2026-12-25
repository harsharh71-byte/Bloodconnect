import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { env } from "./env.js";
let memoryServer = null;
let databaseMode = "external-mongodb";
async function connectDatabase() {
  if (mongoose.connection.readyState === 1) {
    return { mode: databaseMode, uri: mongoose.connection.host };
  }
  let uri = env.mongodbUri;
  if (uri) {
    databaseMode = "external-mongodb";
    await mongoose.connect(uri);
    console.log("[BloodConnect DB] Connected to configured MongoDB instance.");
    return { mode: databaseMode, uri };
  }
  databaseMode = "embedded-mongodb";
  console.log("[BloodConnect DB] MONGODB_URI not set \u2014 starting embedded local MongoDB...");
  memoryServer = await MongoMemoryServer.create({
    instance: {
      dbName: "bloodconnect"
    }
  });
  uri = memoryServer.getUri();
  await mongoose.connect(uri);
  console.log("[BloodConnect DB] Connected to embedded MongoDB instance.");
  return { mode: databaseMode, uri };
}
function getDatabaseMode() {
  return databaseMode;
}
async function disconnectDatabase() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
export {
  connectDatabase,
  disconnectDatabase,
  getDatabaseMode
};
