const express = require("express");
const router = express.Router();
const productController = require("../Controllers/productController");
const { protect, requireAdminOrShopManager } = require("../middleware/auth");
const upload = require("../middleware/multer");

// Public routes
router.get("/", productController.getAllProducts);
router.get("/featured", productController.getFeaturedProducts);
router.get("/search", productController.searchProducts);
router.get("/category/:categorySlug", productController.getProductsByCategory);
router.get("/:slug", productController.getProduct);

// Protected routes (Admin & Shop Manager)
router.use(protect);
router.use(requireAdminOrShopManager);

router.post(
  "/",
  upload.fields([
    { name: "images", maxCount: 10 },
  ]),
  productController.createProduct
);
router.patch(
  "/:id",
  upload.fields([
    { name: "images", maxCount: 10 },
  ]),
  productController.updateProduct
);
router.delete("/:id", productController.deleteProduct);

module.exports = router;

