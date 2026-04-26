const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { read, write } = require('../middleware/db');

// LOGIN
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

    const users = read('users');
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    if (user.status !== 'approved') return res.status(403).json({ error: 'Account pending approval' });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign(
      { id: user.id, role: user.role, name: user.fullName, pharmacy: user.pharmacy },
      process.env.JWT_SECRET || 'dams_secret_key',
      { expiresIn: '24h' }
    );

    const { password: _, ...safeUser } = user;
    res.json({ token, user: safeUser });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// SIGNUP
router.post('/signup', async (req, res) => {
  try {
    const { fullName, email, password, role, pharmacy, licenseNo, drugLicense, cnic, contact } = req.body;
    if (!fullName || !email || !password || !role) return res.status(400).json({ error: 'Missing required fields' });

    const users = read('users');
    if (users.find(u => u.email.toLowerCase() === email.toLowerCase())) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const hashed = await bcrypt.hash(password, 10);
    const newUser = {
      id: 'usr-' + uuidv4().slice(0, 8),
      fullName, email, password: hashed, role,
      pharmacy: pharmacy || '', licenseNo: licenseNo || '',
      drugLicense: drugLicense || '', cnic: cnic || '',
      contact: contact || '', status: 'pending',
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    write('users', users);
    res.status(201).json({ message: 'Account created. Awaiting admin approval.' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
