const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Organization = require('../models/Organization');

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

// Never send the password hash back to the client.
const profileOf = (org) => ({
  _id: org._id,
  name: org.name,
  email: org.email,
  phone: org.phone,
  logo: org.logo,
  description: org.description,
});

// POST /api/auth/register  (multipart: name, email, phone, password, description, logo)
const register = async (req, res, next) => {
  try {
    const { name, email, phone, password, description } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const exists = await Organization.findOne({ email: email.toLowerCase() });
    if (exists) return res.status(409).json({ message: 'An organization with this email already exists' });

    const hashedPassword = await bcrypt.hash(password, 10);

    const org = await Organization.create({
      name,
      email,
      phone,
      description,
      password: hashedPassword,
      logo: req.file ? req.file.url : '',
    });

    res.status(201).json({ token: generateToken(org._id), organization: profileOf(org) });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/login
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password are required' });

    // password has select:false in the schema, so we ask for it explicitly here.
    const org = await Organization.findOne({ email: email.toLowerCase() }).select('+password');
    if (!org || !(await bcrypt.compare(password, org.password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    if (!org.isActive) return res.status(403).json({ message: 'This account has been deactivated' });

    res.json({ token: generateToken(org._id), organization: profileOf(org) });
  } catch (error) {
    next(error);
  }
};

// GET /api/auth/me
const getMe = async (req, res) => {
  res.json({ organization: profileOf(req.org) });
};

module.exports = { register, login, getMe };
