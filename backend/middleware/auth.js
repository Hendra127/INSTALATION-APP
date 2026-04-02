// Simple authentication middleware placeholder
// In production, replace with JWT or session-based auth

const authMiddleware = (req, res, next) => {
  const apiKey = req.headers['x-api-key'];
  
  // For development, allow all requests
  if (process.env.NODE_ENV === 'development') {
    return next();
  }

  if (!apiKey || apiKey !== process.env.API_KEY) {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized: Invalid or missing API key'
    });
  }

  next();
};

// Request logger middleware
const requestLogger = (req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.url}`);
  next();
};

module.exports = { authMiddleware, requestLogger };
