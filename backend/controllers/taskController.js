const { getDB } = require('../config/db');
const { v4: uuidv4 } = require('uuid');

const db = getDB();

// Get all tasks with optional status filter
const getTasks = async (req, res) => {
  try {
    const { status = 'all', search = '', sort = 'az' } = req.query;
    const tasks = await db.getTasksByStatus(status, search, sort);
    const counts = await db.getCounts();

    res.json({
      success: true,
      data: tasks,
      counts
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get single task
const getTask = async (req, res) => {
  try {
    const task = await db.getTaskById(req.params.id);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }
    res.json({ success: true, data: task });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Create task
const createTask = async (req, res) => {
  try {
    const { id, subId, title, description, status, priority, assignee, location, reportStatus, planDate, distance } = req.body;

    if (!title) {
      return res.status(400).json({ success: false, message: 'Title is required' });
    }

    const newTask = {
      id: id || uuidv4(),
      subId: subId || '',
      title,
      description: description || '',
      status: status || 'progress',
      priority: priority || 'normal',
      assignee: assignee || 'Administrator',
      location: location || { lat: 0, lng: 0, name: 'Unknown' },
      reportStatus: reportStatus || 'Accept',
      planDate: planDate || new Date().toLocaleDateString(),
      distance: distance || '0 km away',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const saved = await db.addTask(newTask);
    if (!saved) throw new Error('Database save failed');
    
    res.status(201).json({ success: true, data: newTask });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update task
const updateTask = async (req, res) => {
  try {
    const { id } = req.params;
    const body = req.body;
    
    const updated = await db.updateTask(id, body);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Site not found or update failed' });
    }
    
    res.json({ success: true, data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Delete task
const deleteTask = async (req, res) => {
  try {
    const deleted = await db.deleteTask(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Task not found or failed' });
    }
    res.json({ success: true, message: 'Task deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Upload photo
const uploadPhoto = async (req, res) => {
  const fs = require('fs');
  const path = require('path');
  const mysql = require('mysql2/promise');

  try {
    const { taskId, photoCategory, imageData } = req.body;
    if (!taskId || !imageData) {
      return res.status(400).json({ success: false, message: 'Missing required data' });
    }

    // Log the data size to debug 500 errors
    const dataSizeKb = Math.round(imageData.length / 1024);
    console.log(`📸 Processing upload for ${taskId} (${dataSizeKb} KB)`);

    // Use a lightweight approach to save the file
    const base64Data = imageData.split(';base64,').pop();
    const fileName = `photo_${taskId.replace(/[^a-z0-9]/gi, '_')}_${Date.now()}.jpg`;
    const uploadDir = path.join(__dirname, '../../public/uploads');

    if (!fs.existsSync(uploadDir)){
        fs.mkdirSync(uploadDir, { recursive: true });
    }

    const filePath = path.join(uploadDir, fileName);
    fs.writeFileSync(filePath, base64Data, { encoding: 'base64' });

    // Use simple connection and ensure table exists
    const dbConfig = { host: '127.0.0.1', user: 'root', password: '', database: 'onsite_db' };
    const conn = await mysql.createConnection(dbConfig);
    
    try {
      await conn.query(`
        CREATE TABLE IF NOT EXISTS photos (
          id INT AUTO_INCREMENT PRIMARY KEY,
          task_id VARCHAR(100),
          photo_category VARCHAR(100),
          file_path VARCHAR(255),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      
      const query = 'INSERT INTO photos (task_id, photo_category, file_path) VALUES (?, ?, ?)';
      await conn.execute(query, [taskId, photoCategory || 'general', `/public/uploads/${fileName}`]);
    } finally {
      await conn.end();
    }
    
    res.json({ 
      success: true, 
      message: 'Photo synced!', 
      url: `/public/uploads/${fileName}` 
    });
  } catch (error) {
    console.error('💥 Upload Crash:', error);
    res.status(500).json({ 
       success: false, 
       message: 'Internal Error: ' + error.message 
    });
  }
};

const createEngineeringReport = async (req, res) => {
  try {
    const report = req.body;
    
    // We can also create a general task for it to show up in the main list
    // Or just save to engineering_reports table as requested
    const saved = await db.addEngineeringReport(report);
    
    if (!saved) {
      return res.status(500).json({ success: false, message: 'Failed to save engineering report' });
    }
    
    res.status(201).json({ success: true, data: saved });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getEngineeringReports = async (req, res) => {
  try {
    const reports = await db.getEngineeringReports();
    res.json({ success: true, data: reports });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getEngineeringReportByReportId = async (req, res) => {
  const { id } = req.params;
  try {
    const report = await db.getEngineeringReportByReportId(id);
    if (!report) return res.status(404).json({ success: false, message: 'Report not found' });
    res.json({ success: true, data: report });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask,
  uploadPhoto,
  createEngineeringReport,
  getEngineeringReports,
  getEngineeringReportByReportId
};

