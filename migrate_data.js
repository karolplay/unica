const postgres = require('postgres');
const sql = postgres('postgresql://postgres:aOW3u1OssVWh3RUJ@db.nygrvrrkrbikljzyrtlf.supabase.co:5432/postgres');

async function migrate() {
  try {
    const data = [
      { id: 'c7e01805-33e0-4480-9805-768c8ce66ace', name: 'Sports', slug: 'sports', created_at: '2026-01-10 15:48:57.427737+00' },
      { id: '67f93001-6927-41f0-afe1-63ec988f2379', name: 'Music', slug: 'music', created_at: '2026-01-10 15:48:57.427737+00' },
      { id: '7d5b7a3a-64a4-4acb-9b8a-44ae28c5d6b1', name: 'Luxury', slug: 'luxury', created_at: '2026-01-10 15:48:57.427737+00' },
      { id: 'f7b0ad94-4433-464b-b58e-533de1400ba2', name: 'Fine Art', slug: 'art', created_at: '2026-01-10 15:48:57.427737+00' }
    ];

    console.log('Inserting data...');
    await sql`
      INSERT INTO industries ${sql(data)}
      ON CONFLICT (id) DO NOTHING
    `;
    console.log('Data migrated successfully');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  }
}

migrate();
