/**
 * Migration: Create engineering_reports table
 * Run: node scripts/migrate_engineering.js
 */
const mysql = require('mysql2/promise');

const dbConfig = {
  host: '127.0.0.1',
  user: 'root',
  password: '',
  database: 'onsite_db'
};

async function migrate() {
  let connection;
  try {
    connection = await mysql.createConnection(dbConfig);
    console.log('🔗 Connected to MySQL (onsite_db)');

    // 1. Create engineering_reports table
    console.log('📋 Creating engineering_reports table...');
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS engineering_reports (
        id            INT AUTO_INCREMENT PRIMARY KEY,
        report_id     VARCHAR(100)  NOT NULL,
        engineer_name VARCHAR(255)  NOT NULL,
        location_name VARCHAR(255)  NOT NULL,
        address       TEXT,
        team          VARCHAR(100),
        activity_type VARCHAR(200),
        time_start    VARCHAR(50),
        time_end      VARCHAR(50),
        description   TEXT,
        equipment     TEXT,
        status        VARCHAR(100),
        notes         TEXT,
        lat           DECIMAL(10, 8) DEFAULT 0,
        lng           DECIMAL(11, 8) DEFAULT 0,
        created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_eng_report_id  (report_id),
        INDEX idx_eng_created_at (created_at),
        INDEX idx_eng_engineer   (engineer_name),
        INDEX idx_eng_status     (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ engineering_reports table ready.');

    // 2. Verify structure
    const [columns] = await connection.execute('DESCRIBE engineering_reports');
    console.log('\n📊 Table structure:');
    columns.forEach(col => {
      console.log(`   ${col.Field.padEnd(16)} ${col.Type}`);
    });

    // 3. Check row count
    const [[{ count }]] = await connection.execute('SELECT COUNT(*) as count FROM engineering_reports');
    console.log(`\n📈 Total rows: ${count}`);

    console.log('\n🚀 Migration completed successfully!');
  } catch (err) {
    console.error('❌ Migration failed:', err.message);
    process.exit(1);
  } finally {
    if (connection) await connection.end();
  }
}

migrate();
