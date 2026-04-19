const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const errorHandler = require('./middleware/errorHandler');

// Route imports
const authRoutes = require('./modules/auth/auth.routes');
const projectRoutes = require('./modules/projects/project.routes');
const milestoneRoutes = require('./modules/milestones/milestone.routes');
const disputeRoutes = require('./modules/disputes/dispute.routes');
const ledgerController = require('./modules/ledger/ledger.controller');
const auth = require('./middleware/auth');

const app = express();

// --------------- Middleware ---------------

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));

app.use(express.json());
app.use(cookieParser());

// --------------- Health Check ---------------

app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'TrustWork API is running' });
});

// --------------- Routes ---------------

app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/milestones', milestoneRoutes);
app.use('/api/disputes', disputeRoutes);

// Ledger: GET /api/projects/:id/ledger
// We handle this directly to keep the URL structure clean
app.get('/api/projects/:id/ledger', auth, ledgerController.getLedger);

// --------------- Error Handler (must be last) ---------------

app.use(errorHandler);

module.exports = app;
