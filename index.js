// index.js
// Main server: listens for requests, connects to MongoDB, and wires up
// every module â€” auth (with RBAC), jobs, applications (ATS), user/company
// profiles, and the admin dashboard.

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');
const connectDB = require('./db');

const authRoutes = require('./routes/authRoutes');
const jobRoutes = require('./routes/jobRoutes');
const applicationRoutes = require('./routes/applicationRoutes');
const userRoutes = require('./routes/userRoutes');
const adminRoutes = require('./routes/adminRoutes');
const aiRoutes = require('./routes/aiRoutes');

const app = express();
app.set('trust proxy', 1);

// Make sure upload folders exist even on a fresh clone (they're empty so Git
// won't track them).
['resumes', 'avatars', 'logos'].forEach((dir) => {
  fs.mkdirSync(path.join(__dirname, 'uploads', dir), { recursive: true });
});

// --- Middleware ---
app.use(helmet());

const allowedOrigins = [
  'http://localhost:5173',
  process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Origin not allowed by CORS'));
  }
}));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false
});

const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false
});
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// --- Static frontend + uploaded files ---
app.use('/uploads/avatars', express.static(path.join(__dirname, 'uploads', 'avatars')));
app.use('/uploads/logos', express.static(path.join(__dirname, 'uploads', 'logos')));

// --- API routes ---
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/ai', aiLimiter, aiRoutes);

// Simple health check
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// Central error handler â€” catches multer errors (bad file type, too large)
// and anything else that throws synchronously in a route.
app.use((err, req, res, next) => {
  if (err) {
    return res.status(400).json({ message: err.message || 'Something went wrong' });
  }
  next();
});

// Fallback: send index.html for any non-API, non-upload route.

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Job Portal server running at http://localhost:${PORT}`);
  });
});


