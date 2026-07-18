const router = require('express').Router();
const { v4: uuidv4 } = require('uuid');
const { db } = require('../data/store');
const { authenticateToken, requireRole } = require('../middleware/auth');

// Simulate mock transactions
function getMockTransactions(employeeId) {
  const txns = [];
  for (let i = 0; i < 10; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i * 9);
    txns.push({
      id: uuidv4(), date: d.toISOString().split('T')[0],
      description: i === 0 ? 'Salary Payment - May 2026' : i % 3 === 0 ? 'Bank Transfer' : 'POS Purchase',
      amount: i === 0 ? 347500 : -(1000 + Math.floor(Math.random() * 5000)),
      balance: 400000 - i * 15000
    });
  }
  return txns;
}

// GET /banking/accounts/:employeeId/balance
router.get('/accounts/:employeeId/balance', authenticateToken, (req, res) => {
  if (req.user.role === 'employee' && req.user.employee_id !== req.params.employeeId) {
    return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Access denied.' } });
  }
  const account = db.employee_bank_accounts.find(b => b.employee_id === req.params.employeeId && b.is_primary);
  if (!account) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'No primary bank account found.' } });
  // Mock balance from "banking API"
  const balance = 350000 + Math.floor(Math.random() * 100000);
  res.json({ employee_id: req.params.employeeId, bank_code: account.bank_code, account_name: account.account_name, balance, currency: 'GHS', as_of: new Date().toISOString() });
});

// GET /banking/accounts/:employeeId/transactions
router.get('/accounts/:employeeId/transactions', authenticateToken, (req, res) => {
  if (req.user.role === 'employee' && req.user.employee_id !== req.params.employeeId) {
    return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Access denied.' } });
  }
  const transactions = getMockTransactions(req.params.employeeId);
  res.json({ employee_id: req.params.employeeId, transactions, period: 'last_90_days' });
});

// POST /banking/accounts/link
router.post('/accounts/link', authenticateToken, (req, res) => {
  const { employee_id, bank_code, account_number, account_name } = req.body;
  if (!employee_id || !bank_code || !account_number) {
    return res.status(400).json({ error: { code: 'MISSING_FIELDS', message: 'employee_id, bank_code, account_number required.' } });
  }
  const existing = db.employee_bank_accounts.find(b => b.employee_id === employee_id && b.is_primary);
  if (existing) existing.is_primary = false;
  const account = {
    id: uuidv4(), employee_id, bank_code,
    account_number_enc: `enc_${Buffer.from(account_number).toString('base64')}`,
    account_name: account_name || 'Account Holder',
    is_verified: true, is_primary: true,
    verified_at: new Date().toISOString(), created_at: new Date().toISOString()
  };
  db.employee_bank_accounts.push(account);
  res.status(201).json({ ...account, account_number_enc: '****' + account_number.slice(-4) });
});

// GET /banking/statements/:employeeId
router.get('/statements/:employeeId', authenticateToken, (req, res) => {
  if (req.user.role === 'employee' && req.user.employee_id !== req.params.employeeId) {
    return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Access denied.' } });
  }
  const transactions = getMockTransactions(req.params.employeeId);
  const account = db.employee_bank_accounts.find(b => b.employee_id === req.params.employeeId && b.is_primary);
  res.json({ statement: { employee_id: req.params.employeeId, account_name: account?.account_name || 'N/A', bank_code: account?.bank_code || 'N/A', generated_at: new Date().toISOString(), transactions } });
});

module.exports = router;
