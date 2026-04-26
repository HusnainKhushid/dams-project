const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const auth = require('../middleware/auth');
const { read, write } = require('../middleware/db');

// Admin only middleware
const adminOnly = (req, res, next) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  next();
};

// GET all users (admin)
router.get('/', auth, adminOnly, (req, res) => {
  const users = read('users').map(({ password, ...u }) => u);
  res.json(users);
});

// APPROVE / SUSPEND user
router.patch('/:id/status', auth, adminOnly, (req, res) => {
  const { status } = req.body;
  const users = read('users');
  const idx = users.findIndex(u => u.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  users[idx].status = status;
  write('users', users);
  const { password, ...safe } = users[idx];
  res.json(safe);
});

// DELETE user
router.delete('/:id', auth, adminOnly, (req, res) => {
  const users = read('users');
  const idx = users.findIndex(u => u.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  users.splice(idx, 1);
  write('users', users);
  res.json({ message: 'Deleted' });
});

// Stats for admin dashboard
router.get('/stats', auth, adminOnly, (req, res) => {
  const users = read('users');
  const prescriptions = read('prescriptions');
  const drugs = read('drugs');
  const transfers = read('transfers');
  const patients = read('patients');

  res.json({
    totalUsers: users.filter(u => u.status === 'approved').length,
    pendingApprovals: users.filter(u => u.status === 'pending').length,
    totalPrescriptions: prescriptions.length,
    pendingPrescriptions: prescriptions.filter(p => p.status === 'pending').length,
    dispensedToday: prescriptions.filter(p => {
      const today = new Date().toDateString();
      return p.status === 'dispensed' && new Date(p.updatedAt || p.createdAt).toDateString() === today;
    }).length,
    totalDrugs: drugs.length,
    lowStockDrugs: drugs.filter(d => d.status === 'low' || d.status === 'critical').length,
    pendingTransfers: transfers.filter(t => t.status === 'pending').length,
    totalPatients: patients.length
  });
});

module.exports = router;
