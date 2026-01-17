
import { createClient } from "@libsql/client";
import postgres from "postgres";

const turso = createClient({
  url: process.env.TURSO_CONNECTION_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

const sql = postgres(process.env.DATABASE_URL);

const tables = [
  "federations",
  "clubs",
  "user", // auth user
  "users", // app user
  "inspectors",
  "players",
  "matches",
  "jerseys",
  "nfc_tags",
  "auctions",
  "bids",
  "transactions",
  "ownership_ledger",
  "jersey_history",
  "unica_hash_records",
  "scan_logs",
  "account",
  "session",
  "verification"
];

async function migrate() {
  try {
    for (const tableName of tables) {
      console.log(`Migrating table: ${tableName}...`);
      
      const { rows } = await turso.execute(`SELECT * FROM ${tableName}`);
      
      if (rows.length === 0) {
        console.log(`Table ${tableName} is empty, skipping.`);
        continue;
      }

      // Prepare data for PostgreSQL
      const data = rows.map(row => {
        const newRow = { ...row };
        
        // Handle specific table/column mappings
        if (tableName === "jerseys") {
          // media_images and media_videos are jsonb in PG, but might be strings in Turso
          if (typeof newRow.media_images === 'string') {
            try { newRow.media_images = JSON.parse(newRow.media_images); } catch(e) { newRow.media_images = []; }
          }
          if (typeof newRow.media_videos === 'string') {
            try { newRow.media_videos = JSON.parse(newRow.media_videos); } catch(e) { newRow.media_videos = []; }
          }
        }

        if (tableName === "user" || tableName === "account" || tableName === "session" || tableName === "verification") {
          // Better Auth tables might have boolean as 0/1 in Turso
          if (newRow.email_verified !== undefined) {
            newRow.email_verified = !!newRow.email_verified;
          }
          // Convert timestamp strings to Date objects for PG if necessary
          if (newRow.created_at) newRow.created_at = new Date(newRow.created_at);
          if (newRow.updated_at) newRow.updated_at = new Date(newRow.updated_at);
          if (newRow.expires_at) newRow.expires_at = new Date(newRow.expires_at);
          if (newRow.access_token_expires_at) newRow.access_token_expires_at = new Date(newRow.access_token_expires_at);
          if (newRow.refresh_token_expires_at) newRow.refresh_token_expires_at = new Date(newRow.refresh_token_expires_at);
        }

        return newRow;
      });

      // Insert into Supabase
      // Using postgres.js helper to handle object keys
      await sql`
        INSERT INTO ${sql(tableName)} ${sql(data)}
        ON CONFLICT (id) DO NOTHING
      `;
      
      console.log(`Migrated ${rows.length} rows into ${tableName}.`);

      // Reset sequence for serial primary keys
      if (tableName !== "user" && tableName !== "session" && tableName !== "account" && tableName !== "verification") {
        const res = await sql`SELECT MAX(id) FROM ${sql(tableName)}`;
        const maxId = res[0].max;
        if (maxId) {
          await sql`SELECT setval(pg_get_serial_sequence(${tableName}, 'id'), ${maxId})`;
          console.log(`Reset sequence for ${tableName} to ${maxId}.`);
        }
      }
    }

    console.log("Migration completed successfully!");
    process.exit(0);
  } catch (err) {
    console.error("Migration error:", err);
    process.exit(1);
  }
}

migrate();
