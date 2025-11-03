const express = require("express");
const router = express.Router();
const reviewController = require("../Controllers/reviewController");
const { protect, requireAdminOrSupport } = require("../middleware/auth");
const upload = require("../middleware/multer");

// Public routes
router.get("/product/:productId", reviewController.getProductReviews);

// User routes
router.use(protect);

router.post("/", upload.array("images", 5), reviewController.createReview);
router.patch("/:id", reviewController.updateReview);
router.delete("/:id", reviewController.deleteReview);

// Admin/Support routes
router.get("/admin/all", requireAdminOrSupport, reviewController.getAllReviews);
router.patch("/admin/:id/approve", requireAdminOrSupport, reviewController.approveReview);
router.patch("/admin/:id/reply", requireAdminOrSupport, reviewController.replyToReview);

module.exports = router;

