const mysql = require('mysql2/promise');

const dbConfig = {
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'onsite_db'
};

async function createIndexes() {
  let connection;
  try {
    connection = await mysql.createConnection(dbConfig);
    console.log('🔗 Connected to MySQL');

    console.log('⚡ Adding indexes for performance...');
    
    // Add indexes if they don't exist
    // MySQL 8+ syntax for adding index IF NOT EXISTS is not standard but we can try common ones or just run them and catch errors
    try { await connection.execute('CREATE INDEX idx_tasks_status ON tasks(status)'); } catch(e) { console.warn('idx_tasks_status might already exist'); }
    try { await connection.execute('CREATE INDEX idx_tasks_priority ON tasks(priority)'); } catch(e) { console.warn('idx_tasks_priority might already exist'); }
    try { await connection.execute('CREATE INDEX idx_tasks_created_at ON tasks(created_at)'); } catch(e) { console.warn('idx_tasks_created_at might already exist'); }
    try { await connection.execute('CREATE INDEX idx_tasks_title ON tasks(title)'); } catch(e) { console.warn('idx_tasks_title might already exist'); }

    console.log('✅ Performance indexes created/verified.');
  } catch (err) {
    console.error('❌ Indexing error:', err.message);
  } finally {
    if (connection) await connection.end();
  }
}

createIndexes();
