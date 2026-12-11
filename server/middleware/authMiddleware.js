const jwt = require('jsonwebtoken');
const Organization = require('../models/Organization');

// Verifies the Bearer token and attaches the logged-in organization as req.org.
const protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Not authorized, token missing' });
    }

    const token = header.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const org = await Organization.findById(decoded.id).select('-password');
    if (!org || !org.isActive) {
      return res.status(401).json({ message: 'Account not found or inactive' });
    }

    req.org = org;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Not authorized, token invalid or expired' });
  }
};

module.exports = { protect };
