const express = require("express");
const router = express.Router();
const addressController = require("../Controllers/addressController");
const { protect } = require("../middleware/auth");

// All routes require authentication
router.use(protect);

router.get("/", addressController.getMyAddresses);
router.post("/", addressController.createAddress);
router.get("/:id", addressController.getAddress);
router.patch("/:id", addressController.updateAddress);
router.patch("/:id/set-default", addressController.setDefaultAddress);
router.delete("/:id", addressController.deleteAddress);

module.exports = router;

