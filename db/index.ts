import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "./schema";

import { requireEnv } from "@/lib/env";

type Db = ReturnType<typeof drizzle<typeof schema>>;

const globalForDb = globalThis as unknown as {
  postgresClient?: ReturnType<typeof postgres>;
  db?: Db;
};

export function getDb(): Db {
  if (globalForDb.db) return globalForDb.db;

  const connectionString = requireEnv("DATABASE_URL");
  const client =
    globalForDb.postgresClient ??
    postgres(connectionString, {
      prepare: false,
      max: 10,
    });

  const db = drizzle(client, { schema });

  if (process.env.NODE_ENV !== "production") {
    globalForDb.postgresClient = client;
    globalForDb.db = db;
  }

  return db;
}

export type Database = Db;
export { schema };
