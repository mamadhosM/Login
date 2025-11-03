const express = require("express");
const router = express.Router();
const cartController = require("../Controllers/cartController");
const { protect } = require("../middleware/auth");

// All routes require authentication
router.use(protect);

router.get("/", cartController.getMyCart);
router.post("/", cartController.addToCart);
router.post("/apply-coupon", cartController.applyCoupon);
router.post("/remove-coupon", cartController.removeCoupon);
router.patch("/item/:itemId", cartController.updateCartItem);
router.delete("/item/:itemId", cartController.removeFromCart);
router.delete("/", cartController.clearCart);

module.exports = router;

