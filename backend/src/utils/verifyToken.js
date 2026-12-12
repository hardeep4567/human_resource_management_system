const jwt = require('jsonwebtoken');
const { env } = require('../config/env');

const verifyToken = (token) => jwt.verify(token, env.jwtSecret);

module.exports = { verifyToken };
