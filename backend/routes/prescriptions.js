const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const auth = require('../middleware/auth');
const { read, write } = require('../middleware/db');

// Multer config for prescription images
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../uploads'));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `rx-${uuidv4()}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|webp|pdf/;
    const ext = allowed.test(path.extname(file.originalname).toLowerCase());
    const mime = allowed.test(file.mimetype);
    if (ext && mime) cb(null, true);
    else cb(new Error('Only image files and PDFs are allowed'));
  }
});

// GET all prescriptions (filtered by role)
router.get('/', auth, (req, res) => {
  const all = read('prescriptions');
  let filtered = all;
  if (req.user.role === 'hp') filtered = all.filter(p => p.type === 'hp');
  else if (req.user.role === 'cp') filtered = all.filter(p => p.type === 'cp');
  res.json(filtered);
});

// GET single prescription
router.get('/:id', auth, (req, res) => {
  const all = read('prescriptions');
  const rx = all.find(p => p.id === req.params.id);
  if (!rx) return res.status(404).json({ error: 'Not found' });
  res.json(rx);
});

// CREATE prescription with optional image + CNIC duplicate check
router.post('/', auth, upload.single('prescriptionImage'), (req, res) => {
  try {
    const { customerName, cnic, age, gender, prescribedBy, drugs, notes } = req.body;
    if (!customerName || !cnic) return res.status(400).json({ error: 'Customer name and CNIC are required' });

    const all = read('prescriptions');

    // CNIC duplicate check — only check pending prescriptions
    const existing = all.find(p =>
      p.cnic === cnic &&
      p.status === 'pending' &&
      p.type === req.user.role
    );
    if (existing) {
      return res.status(409).json({
        error: `A pending prescription already exists for CNIC ${cnic} (${existing.id}). Please dispense or reject it before creating a new one.`
      });
    }

    const type = req.user.role === 'admin' ? (req.body.type || 'cp') : req.user.role;
    const idPrefix = type === 'hp' ? 'RX-HP' : 'RX-CP';
    const rxId = `${idPrefix}-${new Date().getFullYear()}-${String(all.length + 1).padStart(3, '0')}`;

    let parsedDrugs = [];
    try { parsedDrugs = typeof drugs === 'string' ? JSON.parse(drugs) : (drugs || []); } catch { parsedDrugs = []; }

    const newRx = {
      id: rxId,
      type,
      customerName,
      cnic,
      age: age || null,
      gender: gender || null,
      prescribedBy: prescribedBy || '',
      pharmacistId: req.user.id,
      pharmacy: req.user.pharmacy,
      drugs: parsedDrugs,
      notes: notes || '',
      status: 'pending',
      prescriptionImage: req.file ? `/uploads/${req.file.filename}` : null,
      createdAt: new Date().toISOString()
    };

    all.push(newRx);
    write('prescriptions', all);
    res.status(201).json(newRx);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Server error' });
  }
});

// UPDATE prescription status (dispense / reject)
router.patch('/:id/status', auth, (req, res) => {
  const { status } = req.body;
  if (!['pending', 'dispensed', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }
  const all = read('prescriptions');
  const idx = all.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  all[idx].status = status;
  all[idx].updatedAt = new Date().toISOString();
  all[idx].updatedBy = req.user.id;
  write('prescriptions', all);
  res.json(all[idx]);
});

// DELETE prescription
router.delete('/:id', auth, (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  const all = read('prescriptions');
  const idx = all.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  all.splice(idx, 1);
  write('prescriptions', all);
  res.json({ message: 'Deleted' });
});

module.exports = router;
