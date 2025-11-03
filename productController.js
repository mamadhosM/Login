const Product = require("../Models/Product");
const Category = require("../Models/Category");
const AppError = require("../utils/appError");
const catchAsync = require("../utils/catchAsync");
const APIFeatures = require("../Utils/apiFeatures");

const getAllProducts = catchAsync(async (req, res, next) => {
  const features = new APIFeatures(
    Product.find({ isActive: true }).populate("category", "name slug"),
    req.query
  )
    .filter()
    .sort()
    .limitFields()
    .paginate();

  const products = await features.query;

  res.status(200).json({
    status: "success",
    results: products.length,
    data: {
      products,
    },
  });
});

const getProduct = catchAsync(async (req, res, next) => {
  const product = await Product.findOne({
    slug: req.params.slug,
    isActive: true,
  })
    .populate("category", "name slug")
    .populate("reviews");

  if (!product) {
    return next(new AppError("Product not found.", 404));
  }

  // Increment view count
  product.viewCount += 1;
  await product.save({ validateBeforeSave: false });

  res.status(200).json({
    status: "success",
    data: {
      product,
    },
  });
});

const createProduct = catchAsync(async (req, res, next) => {
  const productData = { ...req.body, createdBy: req.user.id };
  
  // Handle images if uploaded
  if (req.files && req.files.length > 0) {
    productData.images = req.files.map((file, index) => ({
      url: file.filename,
      isPrimary: index === 0,
    }));
  }

  const product = await Product.create(productData);

  res.status(201).json({
    status: "success",
    data: {
      product,
    },
  });
});

const updateProduct = catchAsync(async (req, res, next) => {
  const product = await Product.findById(req.params.id);

  if (!product) {
    return next(new AppError("Product not found.", 404));
  }

  // Handle images if uploaded
  if (req.files && req.files.length > 0) {
    req.body.images = req.files.map((file, index) => ({
      url: file.filename,
      isPrimary: index === 0,
    }));
  }

  const updatedProduct = await Product.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true, runValidators: true }
  );

  res.status(200).json({
    status: "success",
    data: {
      product: updatedProduct,
    },
  });
});

const deleteProduct = catchAsync(async (req, res, next) => {
  const product = await Product.findByIdAndUpdate(
    req.params.id,
    { isActive: false },
    { new: true }
  );

  if (!product) {
    return next(new AppError("Product not found.", 404));
  }

  res.status(200).json({
    status: "success",
    message: "Product has been deactivated.",
  });
});

const getFeaturedProducts = catchAsync(async (req, res, next) => {
  const limit = req.query.limit || 10;
  const products = await Product.find({
    isActive: true,
    isFeatured: true,
  })
    .populate("category", "name slug")
    .limit(limit)
    .sort("-createdAt");

  res.status(200).json({
    status: "success",
    results: products.length,
    data: {
      products,
    },
  });
});

const getProductsByCategory = catchAsync(async (req, res, next) => {
  const category = await Category.findOne({ slug: req.params.categorySlug });
  
  if (!category) {
    return next(new AppError("Category not found.", 404));
  }

  const features = new APIFeatures(
    Product.find({ category: category._id, isActive: true }).populate("category", "name slug"),
    req.query
  )
    .filter()
    .sort()
    .limitFields()
    .paginate();

  const products = await features.query;

  res.status(200).json({
    status: "success",
    results: products.length,
    category: {
      name: category.name,
      slug: category.slug,
    },
    data: {
      products,
    },
  });
});

const searchProducts = catchAsync(async (req, res, next) => {
  const searchTerm = req.query.q;
  
  if (!searchTerm) {
    return next(new AppError("Search term is required.", 400));
  }

  const regex = new RegExp(searchTerm, "i");
  const products = await Product.find({
    $or: [
      { name: regex },
      { description: regex },
      { brand: regex },
      { tags: { $in: [regex] } },
    ],
    isActive: true,
  })
    .populate("category", "name slug")
    .limit(50)
    .sort("-viewCount -sellCount");

  res.status(200).json({
    status: "success",
    results: products.length,
    data: {
      products,
    },
  });
});

module.exports = {
  getAllProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  getFeaturedProducts,
  getProductsByCategory,
  searchProducts,
};

