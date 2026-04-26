const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const auth = require('../middleware/auth');
const { read, write } = require('../middleware/db');

router.get('/', auth, (req, res) => res.json(read('transfers')));

router.post('/', auth, (req, res) => {
  const { direction, targetPharmacy, drugName, quantity, reason, urgency } = req.body;
  if (!drugName || !quantity) return res.status(400).json({ error: 'Drug and quantity required' });
  const transfers = read('transfers');
  const newTransfer = {
    id: 'TRF-' + uuidv4().slice(0, 8).toUpperCase(),
    direction: direction || 'HP → CP',
    fromPharmacy: req.user.pharmacy,
    targetPharmacy: targetPharmacy || '',
    drugName, quantity: Number(quantity),
    reason: reason || '', urgency: urgency || 'Normal',
    requestedBy: req.user.id, status: 'pending',
    createdAt: new Date().toISOString()
  };
  transfers.push(newTransfer);
  write('transfers', transfers);
  res.status(201).json(newTransfer);
});

router.patch('/:id/status', auth, (req, res) => {
  const { status } = req.body;
  const transfers = read('transfers');
  const idx = transfers.findIndex(t => t.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  transfers[idx].status = status;
  transfers[idx].updatedAt = new Date().toISOString();
  write('transfers', transfers);
  res.json(transfers[idx]);
});

module.exports = router;
