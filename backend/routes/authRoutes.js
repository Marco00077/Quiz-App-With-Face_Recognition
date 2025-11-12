const express = require('express');
const router = express.Router();
const { findUser, addUser } = require('../models/User');
const { generateToken, authenticateToken } = require('../middleware/auth');

// Login route
router.post('/login', (req, res) => {
  const { username, password } = req.body;
  const user = findUser(username);

  if (!user || user.password !== password) {
    return res.status(401).json({ message: 'Invalid username or password' });
  }

  const token = generateToken(user);
  res.json({
    token,
    user: {
      id: user.id,
      username: user.username,
      role: user.role
    }
  });
});

// Token verification route
router.get('/verify', authenticateToken, (req, res) => {
  res.json({ valid: true });
});

// Register route
router.post('/register', (req, res) => {
  const { username, password } = req.body;
  
  if (findUser(username)) {
    return res.status(400).json({ message: 'Username already exists' });
  }

  const newUser = addUser(username, password);
  const token = generateToken(newUser);
  
  res.status(201).json({
    token,
    user: {
      id: newUser.id,
      username: newUser.username,
      role: newUser.role
    }
  });
});

module.exports = router; 