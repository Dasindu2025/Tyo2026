import { readFileSync } from 'fs';
import { join } from 'path';
import postgres from 'postgres';

const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://postgres:password@localhost:5432/tyotrack';

async function migrate() {
  console.log('🔄 Starting database migration...');
  
  const sql = postgres(DATABASE_URL, { max: 1 });
  
  try {
    // Run migrations in order
    const migrations = [
      '001_create_schema.sql',
      '002_helper_functions.sql',
      '003_seed_data.sql',
    ];
    
    for (const migration of migrations) {
      console.log(`📄 Running migration: ${migration}`);
      const migrationPath = join(__dirname, '..', 'migrations', migration);
      const migrationSQL = readFileSync(migrationPath, 'utf-8');
      
      // Execute migration
      await sql.unsafe(migrationSQL);
      console.log(`✅ Completed: ${migration}`);
    }
    
    console.log('✅ All migrations completed successfully!');
  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  } finally {
    await sql.end();
  }
}

// Run migrations
migrate().catch((error) => {
  console.error(error);
  process.exit(1);
});
