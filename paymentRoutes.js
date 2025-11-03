const express = require("express");
const router = express.Router();
const paymentController = require("../Controllers/paymentController");
const { protect } = require("../middleware/auth");

// All payment routes require authentication
router.use(protect);

router.post("/intent", paymentController.createPaymentIntent);
router.post("/confirm", paymentController.confirmPayment);

module.exports = router;

