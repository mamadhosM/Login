const Category = require("../Models/Category");
const Product = require("../Models/Product");
const AppError = require("../utils/appError");
const catchAsync = require("../utils/catchAsync");

const getAllCategories = catchAsync(async (req, res, next) => {
  const categories = await Category.find({ isActive: true })
    .populate("subcategories")
    .sort("displayOrder");

  res.status(200).json({
    status: "success",
    results: categories.length,
    data: {
      categories,
    },
  });
});

const getCategory = catchAsync(async (req, res, next) => {
  const category = await Category.findOne({
    slug: req.params.slug,
    isActive: true,
  }).populate("subcategories");

  if (!category) {
    return next(new AppError("Category not found.", 404));
  }

  res.status(200).json({
    status: "success",
    data: {
      category,
    },
  });
});

const createCategory = catchAsync(async (req, res, next) => {
  const categoryData = req.body;
  
  // Handle image if uploaded
  if (req.file) {
    categoryData.image = req.file.filename;
  }

  const category = await Category.create(categoryData);

  res.status(201).json({
    status: "success",
    data: {
      category,
    },
  });
});

const updateCategory = catchAsync(async (req, res, next) => {
  // Handle image if uploaded
  if (req.file) {
    req.body.image = req.file.filename;
  }

  const category = await Category.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true, runValidators: true }
  );

  if (!category) {
    return next(new AppError("Category not found.", 404));
  }

  res.status(200).json({
    status: "success",
    data: {
      category,
    },
  });
});

const deleteCategory = catchAsync(async (req, res, next) => {
  // Check if category has products
  const productsCount = await Product.countDocuments({
    category: req.params.id,
    isActive: true,
  });

  if (productsCount > 0) {
    return next(
      new AppError(
        "Cannot delete category with active products. Please remove or reassign products first.",
        400
      )
    );
  }

  const category = await Category.findByIdAndUpdate(
    req.params.id,
    { isActive: false },
    { new: true }
  );

  if (!category) {
    return next(new AppError("Category not found.", 404));
  }

  res.status(200).json({
    status: "success",
    message: "Category has been deactivated.",
  });
});

const getCategoryStats = catchAsync(async (req, res, next) => {
  const category = await Category.findById(req.params.id);
  
  if (!category) {
    return next(new AppError("Category not found.", 404));
  }

  const stats = await Product.aggregate([
    { $match: { category: category._id, isActive: true } },
    {
      $group: {
        _id: "$category",
        totalProducts: { $sum: 1 },
        avgPrice: { $avg: "$price" },
        totalStock: { $sum: "$stock" },
        avgRating: { $avg: "$rating.average" },
      },
    },
  ]);

  res.status(200).json({
    status: "success",
    data: {
      category: {
        name: category.name,
        slug: category.slug,
      },
      stats: stats[0] || {
        totalProducts: 0,
        avgPrice: 0,
        totalStock: 0,
        avgRating: 0,
      },
    },
  });
});

module.exports = {
  getAllCategories,
  getCategory,
  createCategory,
  updateCategory,
  deleteCategory,
  getCategoryStats,
};

