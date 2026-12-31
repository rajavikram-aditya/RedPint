const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const connectDB = require('./src/config/db');
const { uploadsBaseDir } = require('./src/utils/uploader');

const app = express();

// --------------- Middleware ---------------
const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173,http://localhost:8080')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

if (process.env.VERCEL_URL) {
  allowedOrigins.push(`https://${process.env.VERCEL_URL}`);
}
if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
  allowedOrigins.push(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
}

app.use(cors({
  origin: (origin, callback) => {
    // allow server-to-server / same-origin / REST tools without origin
    if (!origin) return callback(null, true);
    if (
      allowedOrigins.includes(origin) ||
      /^http:\/\/localhost:\d+$/.test(origin) ||
      /^http:\/\/127\.0\.0\.1:\d+$/.test(origin) ||
      /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)
    ) {
      return callback(null, true);
    }
    return callback(new Error(`CORS blocked for origin: ${origin}`));
  },
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Uploads serving (local disk or ephemeral /tmp on Vercel)
app.get('/uploads/:folder/:filename', (req, res) => {
  const folder = path.basename(req.params.folder);
  const filename = path.basename(req.params.filename);
  const filePath = path.join(uploadsBaseDir, folder, filename);
  if (fs.existsSync(filePath)) {
    return res.sendFile(filePath);
  }
  return res.status(404).json({ success: false, message: 'File not found' });
});

// --------------- Health check ---------------
app.get('/api/health', async (req, res) => {
  let dbStatus = 'disconnected';
  try {
    await connectDB();
    dbStatus = 'connected';
  } catch (err) {
    dbStatus = `error: ${err.message}`;
  }
  res.json({ status: 'ok', db: dbStatus, timestamp: new Date().toISOString() });
});

// Ensure database connection is ready before handling API routes (serverless-safe)
app.use('/api', async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    next(err);
  }
});

// --------------- Routes ---------------
const authRoutes = require('./src/routes/auth.routes');
const donorRoutes = require('./src/routes/donor.routes');
const hospitalRoutes = require('./src/routes/hospital.routes');
const adminRoutes = require('./src/routes/admin.routes');
const bloodRequestRoutes = require('./src/routes/bloodRequest.routes');
const matchRoutes = require('./src/routes/match.routes');
const donationRoutes = require('./src/routes/donation.routes');
const hospitalStockRoutes = require('./src/routes/hospitalStock.routes');
const driveRoutes = require('./src/routes/drive.routes');
const notificationRoutes = require('./src/routes/notification.routes');

app.use('/api/auth', authRoutes);
app.use('/api/donors', donorRoutes);
app.use('/api/hospitals', hospitalRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/blood-requests', bloodRequestRoutes);
app.use('/api/matches', matchRoutes);
app.use('/api/donations', donationRoutes);
app.use('/api/hospital-stock', hospitalStockRoutes);
app.use('/api/drives', driveRoutes);
app.use('/api/notifications', notificationRoutes);

// --------------- Error handler ---------------
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
  });
});

// --------------- Start (local standalone mode only) ---------------
const PORT = process.env.PORT || 5001;

if (require.main === module) {
  connectDB()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`🩸 RedPint API running on port ${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start RedPint API:', err.message);
      process.exit(1);
    });
}

module.exports = app;
