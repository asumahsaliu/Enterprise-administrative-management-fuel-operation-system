const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: [
    'http://localhost:5173',
    'https://eamfos-frontend.onrender.com'
  ],
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/employees', require('./routes/employees'));
app.use('/api/payroll', require('./routes/payroll'));
app.use('/api/fuel', require('./routes/fuel'));
app.use('/api/attendance', require('./routes/attendance'));
app.use('/api/assets', require('./routes/assets'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/banking', require('./routes/banking'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'EAMFOS API', timestamp: new Date().toISOString(), version: '1.0.0' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred.' } });
});

app.listen(PORT, () => {
  console.log(`\n╔═══════════════════════════════════════════════════╗`);
  console.log(`║   EAMFOS API Server running on port ${PORT}          ║`);
  console.log(`║   http://localhost:${PORT}/api/health                 ║`);
  console.log(`╠═══════════════════════════════════════════════════╣`);
  console.log(`║  Demo Credentials:                                ║`);
  console.log(`║  Admin    → admin@petrocore.com / Admin@1234      ║`);
  console.log(`║  Manager  → manager@petrocore.com / Manager@1234  ║`);
  console.log(`║  Employee → john.doe@petrocore.com / Employee@1234║`);
  console.log(`╚═══════════════════════════════════════════════════╝\n`);
});

module.exports = app;
