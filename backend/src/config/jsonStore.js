import { randomBytes } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

const emptyDatabase = () => ({
  users: [],
  classes: [],
  subjects: [],
  timetable: [],
  attendance: [],
  exams: [],
  fees: [],
  notices: []
});

let database;
let databasePath;
let writeQueue = Promise.resolve();

export async function initializeJsonDatabase() {
  databasePath = path.resolve(process.cwd(), process.env.JSON_DB_PATH || "data/school.json");
  await mkdir(path.dirname(databasePath), { recursive: true });

  try {
    const contents = await readFile(databasePath, "utf8");
    database = JSON.parse(contents);
    for (const collection of Object.keys(emptyDatabase())) {
      if (!Array.isArray(database[collection])) {
        throw new Error(`The JSON database is missing the "${collection}" collection.`);
      }
    }
  } catch (error) {
    if (error.code !== "ENOENT") {
      if (error instanceof SyntaxError) {
        throw new Error(`The JSON database at ${databasePath} is invalid JSON. Fix or remove that file to continue.`);
      }
      throw error;
    }
    database = emptyDatabase();
    await saveJsonDatabase();
  }

  console.log(`Local JSON database: ${databasePath}`);
}

export function getJsonDatabase() {
  if (!database) throw new Error("The JSON database has not been initialized.");
  return database;
}

export function createJsonId() {
  return randomBytes(12).toString("hex");
}

export async function saveJsonDatabase() {
  if (!databasePath || !database) throw new Error("The JSON database has not been initialized.");
  const contents = `${JSON.stringify(database, null, 2)}\n`;
  const pendingWrite = writeQueue.catch(() => {}).then(async () => {
    const temporaryPath = `${databasePath}.${process.pid}.tmp`;
    await writeFile(temporaryPath, contents, "utf8");
    await rename(temporaryPath, databasePath);
  });
  writeQueue = pendingWrite;
  await pendingWrite;
}
