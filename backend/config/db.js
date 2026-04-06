const mysql = require('mysql2/promise');

// XAMPP Default Configuration
const dbConfig = {
  host: '127.0.0.1', // Using IP to avoid IPv6 resolution delays on Windows
  user: 'root',
  password: '',
  database: 'onsite_db'
};

let pool = null;

// Initialize connection (Safe start)
try {
  pool = mysql.createPool(dbConfig);
  console.log('💎 MySQL Pool created (XAMPP)');
} catch (err) {
  console.error('❌ Failed to create MySQL pool:', err.message);
}

const getDB = () => {
  // Define db object so we can use self-reference (db.getTaskById) instead of 'this'
  const db = {
    async getTasksByStatus(status, search = '', sort = 'az') {
      if (!pool) return [];
      try {
        let query = 'SELECT id, subId, title, status, priority, plan_date, distance, location_name FROM tasks WHERE 1=1';
        let params = [];
        
        if (status && status !== 'all') {
          query += ' AND status = ?';
          params.push(status);
        }

        if (search) {
          query += ' AND (title LIKE ? OR description LIKE ? OR id LIKE ? OR location_name LIKE ?)';
          const searchVal = `%${search}%`;
          params.push(searchVal, searchVal, searchVal, searchVal);
        }

        if (sort === 'az') query += ' ORDER BY title ASC';
        else if (sort === 'za') query += ' ORDER BY title DESC';
        else if (sort === 'newest') query += ' ORDER BY created_at DESC';
        else if (sort === 'oldest') query += ' ORDER BY created_at ASC';

        const [rows] = await pool.execute(query, params);
        return rows.map(t => ({
          id: t.id,
          subId: t.subId,
          title: t.title || t.id,
          locationName: t.location_name || t.title || t.id,
          status: t.status,
          priority: t.priority,
          planDate: t.plan_date,
          distance: t.distance
        }));
      } catch (err) {
        console.error('❌ Database error:', err.message);
        return [];
      }
    },

    async addTask(task) {
      if (!pool) return null;
      try {
        const query = `
          INSERT INTO tasks 
          (id, subId, title, description, status, priority, assignee, lat, lng, location_name, report_status, plan_date, distance) 
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        const params = [
          task.id, task.subId, task.title, task.description, task.status, 
          task.priority, task.assignee, task.location?.lat || 0, task.location?.lng || 0, 
          task.location?.name || task.title, task.reportStatus, task.planDate, task.distance
        ];
        await pool.execute(query, params);
        return task;
      } catch (err) {
        console.error('❌ Failed to add task:', err.message);
        return null;
      }
    },

    async getTaskById(id) {
      if (!pool) return null;
      try {
        const [rows] = await pool.execute('SELECT * FROM tasks WHERE id = ?', [id]);
        if (rows.length === 0) return null;
        const t = rows[0];
        return {
          id: t.id,
          subId: t.subId,
          title: t.title || t.id,
          description: t.description || 'No description available.',
          status: t.status,
          priority: t.priority,
          assignee: t.assignee,
          location: { 
            lat: parseFloat(t.lat) || 0, 
            lng: parseFloat(t.lng) || 0, 
            name: t.location_name || t.id 
          },
          reportStatus: t.report_status,
          planDate: t.plan_date,
          distance: t.distance,
          createdAt: t.created_at
        };
      } catch (err) {
        return null;
      }
    },

    async updateTask(id, updates) {
      if (!pool) return null;
      try {
        const fields = [];
        const params = [];

        // Mapping mapping JS fields to DB columns
        const mapping = {
          title: 'title',
          description: 'description',
          status: 'status',
          priority: 'priority',
          assignee: 'assignee',
          subId: 'subId',
          reportStatus: 'report_status',
          planDate: 'plan_date',
          distance: 'distance'
        };

        for (const [key, col] of Object.entries(mapping)) {
          if (updates[key] !== undefined) {
             fields.push(`${col} = ?`);
             params.push(updates[key]);
          }
        }

        // Handle location nested
        if (updates.location) {
          if (updates.location.lat !== undefined) { fields.push('lat = ?'); params.push(updates.location.lat); }
          if (updates.location.lng !== undefined) { fields.push('lng = ?'); params.push(updates.location.lng); }
          if (updates.location.name !== undefined) { fields.push('location_name = ?'); params.push(updates.location.name); }
        }

        if (fields.length === 0) return await db.getTaskById(id);

        const query = `UPDATE tasks SET ${fields.join(', ')} WHERE id = ?`;
        params.push(id);
        
        const [result] = await pool.execute(query, params);
        
        // Return latest data from DB
        return await db.getTaskById(id);
      } catch (err) {
        console.error('❌ Update failed:', err.message);
        throw err;
      }
    },

    async deleteTask(id) {
       if (!pool) return false;
       try {
         await pool.execute('DELETE FROM tasks WHERE id = ?', [id]);
         return true;
       } catch (err) {
         return false;
       }
    },

    async getCounts() {
      if (!pool) return { progress: 0, approval: 0, all: 0 };
      try {
        const [rows] = await pool.execute(`
          SELECT 
            SUM(CASE WHEN status = 'progress' THEN 1 ELSE 0 END) as progress,
            SUM(CASE WHEN status = 'approval' THEN 1 ELSE 0 END) as approval,
            COUNT(*) as all_tasks
          FROM tasks
        `);
        const r = rows[0];
        return { 
          progress: parseInt(r.progress) || 0, 
          approval: parseInt(r.approval) || 0, 
          all: parseInt(r.all_tasks) || 0 
        };
      } catch (err) {
        return { progress: 0, approval: 0, all: 0 };
      }
    },

    async addEngineeringReport(report) {
      if (!pool) return null;
      try {
        // Ensure table exists with signature and photo fields
        await pool.execute(`
          CREATE TABLE IF NOT EXISTS engineering_reports (
            id INT AUTO_INCREMENT PRIMARY KEY,
            report_id VARCHAR(100),
            engineer_name VARCHAR(255),
            location_name VARCHAR(255),
            address TEXT,
            team VARCHAR(100),
            activity_type VARCHAR(200),
            time_start VARCHAR(50),
            time_end VARCHAR(50),
            description TEXT,
            equipment TEXT,
            status VARCHAR(100),
            notes TEXT,
            lat DECIMAL(10, 8),
            lng DECIMAL(11, 8),
            photo_before LONGTEXT,
            photo_after LONGTEXT,
            signature_technician LONGTEXT,
            signature_pic LONGTEXT,
            pic_name VARCHAR(255),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
          )
        `);

        const query = `
          INSERT INTO engineering_reports 
          (report_id, engineer_name, location_name, address, team, activity_type, time_start, time_end, description, equipment, status, notes, lat, lng, photo_before, photo_after, signature_technician, signature_pic, pic_name) 
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        const params = [
          report.reportId, report.engineerName, report.locationName, report.address, 
          report.team, report.activityType, report.timeStart, report.timeEnd, 
          report.description, report.equipment, report.status, report.notes, 
          report.lat || 0, report.lng || 0,
          report.photoBefore || null, report.photoAfter || null,
          report.signatureTechnician || null, report.signaturePic || null,
          report.picName || null
        ];
        
        const [result] = await pool.execute(query, params);
        report.dbId = result.insertId;
        return report;
      } catch (err) {
        console.error('❌ Failed to add engineering report:', err.message);
        return null;
      }
    },

    async getEngineeringReports() {
      if (!pool) return [];
      try {
        const [rows] = await pool.execute('SELECT * FROM engineering_reports ORDER BY created_at DESC');
        return rows;
      } catch (err) {
        console.error('❌ Failed to get engineering reports:', err.message);
        return [];
      }
    },

    async getEngineeringReportByReportId(reportId) {
      if (!pool) return null;
      try {
        const [rows] = await pool.execute('SELECT * FROM engineering_reports WHERE report_id = ?', [reportId]);
        return rows.length > 0 ? rows[0] : null;
      } catch (err) {
        console.error('❌ Failed to get engineering report:', err.message);
        return null;
      }
    }
  };
  return db;
};

module.exports = { getDB };

