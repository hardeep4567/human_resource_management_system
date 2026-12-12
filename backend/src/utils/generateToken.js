const jwt = require('jsonwebtoken');
const { env } = require('../config/env');

const generateToken = (payload) => jwt.sign(payload, env.jwtSecret, { expiresIn: '1d' });

module.exports = { generateToken };
