const express = require('express');
const router = express.Router();
const path = require('path');

// Serve the main page
router.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../../frontend/index.html'));
});

// Serve the map page
router.get('/map', (req, res) => {
  res.sendFile(path.join(__dirname, '../../frontend/map.html'));
});


module.exports = router;
