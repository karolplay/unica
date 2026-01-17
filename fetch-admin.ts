
import { drizzle } from 'drizzle-orm/libsql';
import { createClient } from '@libsql/client';
import * as schema from './src/db/schema';
import dotenv from 'dotenv';

dotenv.config();

const client = createClient({
  url: process.env.TURSO_CONNECTION_URL!,
  authToken: process.env.TURSO_AUTH_TOKEN!,
});

const db = drizzle(client, { schema });

async function getAdminEmail() {
  try {
    const admins = await db.select()
      .from(schema.users)
      .where(schema.users.role === 'superadmin' ? undefined : undefined) // Drizzle syntax needs import
      .execute();
    
    // Simpler filter after fetch for robustness
    const admin = admins.find(u => u.role === 'superadmin' || u.role === 'admin');
    
    if (admin) {
      console.log('ADMIN_EMAIL:' + admin.email);
    } else {
      console.log('NO_ADMIN_FOUND');
    }
  } catch (error) {
    console.error(error);
  } finally {
    process.exit(0);
  }
}

getAdminEmail();
