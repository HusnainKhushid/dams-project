const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const auth = require('../middleware/auth');
const { read, write } = require('../middleware/db');

router.get('/', auth, (req, res) => res.json(read('patients')));

router.post('/', auth, (req, res) => {
  const { name, cnic, age, bloodGroup, contact, ward, diagnosis, drugs } = req.body;
  if (!name || !cnic) return res.status(400).json({ error: 'Name and CNIC required' });
  const patients = read('patients');
  const newPatient = {
    id: 'pat-' + uuidv4().slice(0, 8),
    name, cnic, age: age || null, bloodGroup: bloodGroup || '',
    contact: contact || '', ward: ward || '', diagnosis: diagnosis || '',
    drugs: drugs || '', status: 'admitted', addedBy: req.user.id,
    createdAt: new Date().toISOString()
  };
  patients.push(newPatient);
  write('patients', patients);
  res.status(201).json(newPatient);
});

router.patch('/:id', auth, (req, res) => {
  const patients = read('patients');
  const idx = patients.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  patients[idx] = { ...patients[idx], ...req.body, id: patients[idx].id };
  write('patients', patients);
  res.json(patients[idx]);
});

router.delete('/:id', auth, (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  const patients = read('patients');
  const idx = patients.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  patients.splice(idx, 1);
  write('patients', patients);
  res.json({ message: 'Deleted' });
});

module.exports = router;
