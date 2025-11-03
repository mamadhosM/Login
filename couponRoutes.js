const express = require("express");
const router = express.Router();
const couponController = require("../Controllers/couponController");
const { protect, requireAdminOrShopManager } = require("../middleware/auth");

// Public routes
router.get("/public", couponController.getPublicCoupons);
router.post("/validate", couponController.validateCoupon);

// Protected routes (Admin & Shop Manager)
router.use(protect);
router.use(requireAdminOrShopManager);

router.get("/", couponController.getAllCoupons);
router.get("/:id", couponController.getCoupon);
router.post("/", couponController.createCoupon);
router.patch("/:id", couponController.updateCoupon);
router.delete("/:id", couponController.deleteCoupon);

module.exports = router;

