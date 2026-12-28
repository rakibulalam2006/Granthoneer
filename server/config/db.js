import { MongoClient } from "mongodb";

const databaseName = "granthoneer_db";
let client;
let database;

export async function connectToDatabase() {
  const uri = process.env.MONGO_URI;

  if (!uri || uri.includes("<db_username>") || uri.includes("<db_password>")) {
    throw new Error("Replace the MongoDB username and password placeholders in server/.env.");
  }

  client = new MongoClient(uri);

  try {
    await client.connect();
    database = client.db(databaseName);
    await database.command({ ping: 1 });
    return database;
  } catch (error) {
    await client.close();
    client = undefined;
    database = undefined;
    throw error;
  }
}

export function getDatabase() {
  if (!database) {
    throw new Error("Database is not connected.");
  }

  return database;
}

export async function closeDatabaseConnection() {
  if (client) {
    await client.close();
    client = undefined;
    database = undefined;
  }
}
