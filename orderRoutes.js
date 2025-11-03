const express = require("express");
const router = express.Router();
const orderController = require("../Controllers/orderController");
const { protect, requireAdminOrSupport, requireAdminOrShopManager } = require("../middleware/auth");

// User routes
router.use(protect);

router.post("/", orderController.createOrder);
router.get("/my-orders", orderController.getMyOrders);
router.get("/:orderNumber", orderController.getOrder);
router.patch("/cancel/:orderNumber", orderController.cancelOrder);

// Admin/Support routes
router.get("/admin/all", requireAdminOrSupport, orderController.getAllOrders);
router.patch("/admin/:orderNumber", requireAdminOrShopManager, orderController.updateOrderStatus);

module.exports = router;

