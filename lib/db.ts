import { Db, MongoClient, MongoClientOptions } from "mongodb";

const options: MongoClientOptions = {};

declare global {
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

/**
 * Returns a connected MongoClient, caching the connection across HMR reloads
 * in development and across invocations in serverless environments.
 */
export function getMongoClient(): Promise<MongoClient> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error(
      "MONGODB_URI is not set. Add it to .env.local or your deployment environment."
    );
  }

  if (process.env.NODE_ENV === "development") {
    if (!globalThis._mongoClientPromise) {
      const client = new MongoClient(uri, options);
      globalThis._mongoClientPromise = client.connect();
    }
    return globalThis._mongoClientPromise;
  }

  if (!globalThis._mongoClientPromise) {
    const client = new MongoClient(uri, options);
    globalThis._mongoClientPromise = client.connect();
  }
  return globalThis._mongoClientPromise;
}

/**
 * Returns the application MongoDB database instance.
 */
export async function getDb(): Promise<Db> {
  const client = await getMongoClient();
  return client.db(process.env.MONGODB_DB || "daawat");
}

let indexesPromise: Promise<void> | null = null;

/**
 * Ensures required unique indexes exist on parties and memberships collections.
 * Safe to call multiple times; runs once per process lifecycle.
 */
export function ensureIndexes(): Promise<void> {
  if (!indexesPromise) {
    indexesPromise = (async () => {
      const db = await getDb();
      await Promise.all([
        db
          .collection("parties")
          .createIndex({ inviteCode: 1 }, { unique: true, name: "uniq_inviteCode" }),
        db
          .collection("memberships")
          .createIndex(
            { partyId: 1, userId: 1 },
            { unique: true, name: "uniq_party_user" }
          ),
        db
          .collection("memberships")
          .createIndex({ passToken: 1 }, { unique: true, name: "uniq_passToken" }),
      ]);
    })().catch((err) => {
      indexesPromise = null;
      throw err;
    });
  }
  return indexesPromise;
}
