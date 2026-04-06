const express = require('express');
const router = express.Router();
const { requestLogger } = require('../middleware/auth');
const taskController = require('../controllers/taskController');

// Apply logger to all API routes
router.use(requestLogger);

// Task routes
router.get('/tasks', taskController.getTasks);
router.get('/tasks/:id', taskController.getTask);
router.post('/tasks', taskController.createTask);
router.put('/tasks/:id', taskController.updateTask);
router.delete('/tasks/:id', taskController.deleteTask);
router.post('/tasks/photos', taskController.uploadPhoto);

// Engineering routes
router.post('/engineering-reports', taskController.createEngineeringReport);
router.get('/engineering-reports', taskController.getEngineeringReports);
router.get('/engineering-reports/:id', taskController.getEngineeringReportByReportId);

// Health check
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Onsite API is running',
    version: '3.10.2',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
