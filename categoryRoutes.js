const express = require("express");
const router = express.Router();
const categoryController = require("../Controllers/categoryController");
const { protect, requireAdminOrShopManager } = require("../middleware/auth");
const upload = require("../middleware/multer");

// Public routes
router.get("/", categoryController.getAllCategories);
router.get("/stats/:id", categoryController.getCategoryStats);
router.get("/:slug", categoryController.getCategory);

// Protected routes (Admin & Shop Manager)
router.use(protect);
router.use(requireAdminOrShopManager);

router.post("/", upload.single("image"), categoryController.createCategory);
router.patch("/:id", upload.single("image"), categoryController.updateCategory);
router.delete("/:id", categoryController.deleteCategory);

module.exports = router;

