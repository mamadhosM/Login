const express = require('express');
const AuthService = require('./auth.service');

const router = express.Router();

router.post('/signup', AuthService.signup);
router.post('/login', AuthService.login);
// Other routes...

module.exports = router;
