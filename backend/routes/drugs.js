const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const auth = require('../middleware/auth');
const { read, write } = require('../middleware/db');

router.get('/', auth, (req, res) => res.json(read('drugs')));

router.post('/', auth, (req, res) => {
  if (!['admin', 'hp'].includes(req.user.role)) return res.status(403).json({ error: 'Not allowed' });
  const { name, generic, category, strength, form, hpStock, cpStock, minStock, price, expiry } = req.body;
  if (!name) return res.status(400).json({ error: 'Drug name required' });
  const drugs = read('drugs');
  const newDrug = {
    id: 'drug-' + uuidv4().slice(0, 8),
    name, generic: generic || '', category: category || '', strength: strength || '',
    form: form || 'Tablet', hpStock: Number(hpStock) || 0, cpStock: Number(cpStock) || 0,
    minStock: Number(minStock) || 30, price: Number(price) || 0, expiry: expiry || '',
    status: 'ok', createdAt: new Date().toISOString()
  };
  drugs.push(newDrug);
  write('drugs', drugs);
  res.status(201).json(newDrug);
});

router.put('/:id', auth, (req, res) => {
  const drugs = read('drugs');
  const idx = drugs.findIndex(d => d.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  drugs[idx] = { ...drugs[idx], ...req.body, id: drugs[idx].id };
  // Auto-set status
  const stock = req.user.role === 'hp' ? drugs[idx].hpStock : drugs[idx].cpStock;
  drugs[idx].status = stock <= 0 ? 'critical' : stock < drugs[idx].minStock ? 'low' : 'ok';
  write('drugs', drugs);
  res.json(drugs[idx]);
});

router.delete('/:id', auth, (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  const drugs = read('drugs');
  const idx = drugs.findIndex(d => d.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  drugs.splice(idx, 1);
  write('drugs', drugs);
  res.json({ message: 'Deleted' });
});

module.exports = router;
