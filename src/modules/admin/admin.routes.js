const express = require('express');
const AdminController = require('./admin.controller');

const router = express.Router();

router.use('/admin', AdminController);

module.exports = router;
