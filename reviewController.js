const Review = require("../Models/Review");
const Product = require("../Models/Product");
const Order = require("../Models/Order");
const AppError = require("../utils/appError");
const catchAsync = require("../utils/catchAsync");
const APIFeatures = require("../Utils/apiFeatures");

const createReview = catchAsync(async (req, res, next) => {
  const { productId, rating, title, comment, orderNumber } = req.body;

  const product = await Product.findById(productId);
  if (!product || !product.isActive) {
    return next(new AppError("Product not found or inactive.", 404));
  }

  // Check if review already exists
  const existingReview = await Review.findOne({
    product: productId,
    user: req.user.id,
  });
  if (existingReview) {
    return next(new AppError("You have already reviewed this product.", 400));
  }

  // Verify purchase if order number is provided
  let isVerifiedPurchase = false;
  if (orderNumber) {
    const order = await Order.findOne({
      orderNumber,
      user: req.user.id,
      orderStatus: "delivered",
    });
    if (order && order.items.some((item) => item.product.toString() === productId)) {
      isVerifiedPurchase = true;
    }
  }

  const review = await Review.create({
    product: productId,
    user: req.user.id,
    order: orderNumber ? (await Order.findOne({ orderNumber }))?._id : undefined,
    rating,
    title,
    comment,
    isVerifiedPurchase,
  });

  // Update product rating
  await product.updateRating();

  res.status(201).json({
    status: "success",
    message: "Review submitted successfully.",
    data: {
      review,
    },
  });
});

const getProductReviews = catchAsync(async (req, res, next) => {
  const features = new APIFeatures(
    Review.find({
      product: req.params.productId,
      isApproved: true,
      isDeleted: false,
    }),
    req.query
  )
    .filter()
    .sort()
    .paginate();

  const reviews = await features.query.populate({
    path: "user",
    select: "name photo",
  });

  res.status(200).json({
    status: "success",
    results: reviews.length,
    data: {
      reviews,
    },
  });
});

const updateReview = catchAsync(async (req, res, next) => {
  const review = await Review.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id },
    req.body,
    { new: true, runValidators: true }
  );

  if (!review) {
    return next(new AppError("Review not found.", 404));
  }

  // Update product rating
  const product = await Product.findById(review.product);
  if (product) {
    await product.updateRating();
  }

  res.status(200).json({
    status: "success",
    message: "Review updated successfully.",
    data: {
      review,
    },
  });
});

const deleteReview = catchAsync(async (req, res, next) => {
  const review = await Review.findOne({
    _id: req.params.id,
    user: req.user.id,
  });

  if (!review) {
    return next(new AppError("Review not found.", 404));
  }

  // Soft delete
  review.isDeleted = true;
  await review.save();

  // Update product rating
  const product = await Product.findById(review.product);
  if (product) {
    await product.updateRating();
  }

  res.status(200).json({
    status: "success",
    message: "Review deleted successfully.",
  });
});

const getAllReviews = catchAsync(async (req, res, next) => {
  const features = new APIFeatures(Review.find(), req.query)
    .filter()
    .sort()
    .paginate();

  const reviews = await features.query.populate({
    path: "user product",
    select: "name photo name",
  });

  res.status(200).json({
    status: "success",
    results: reviews.length,
    data: {
      reviews,
    },
  });
});

const approveReview = catchAsync(async (req, res, next) => {
  const review = await Review.findByIdAndUpdate(
    req.params.id,
    { isApproved: true },
    { new: true }
  );

  if (!review) {
    return next(new AppError("Review not found.", 404));
  }

  // Update product rating
  const product = await Product.findById(review.product);
  if (product) {
    await product.updateRating();
  }

  res.status(200).json({
    status: "success",
    message: "Review approved.",
    data: {
      review,
    },
  });
});

const replyToReview = catchAsync(async (req, res, next) => {
  const { message } = req.body;

  const review = await Review.findByIdAndUpdate(
    req.params.id,
    {
      reply: {
        message,
        repliedBy: req.user.id,
        repliedAt: new Date(),
      },
    },
    { new: true }
  );

  if (!review) {
    return next(new AppError("Review not found.", 404));
  }

  res.status(200).json({
    status: "success",
    message: "Reply added to review.",
    data: {
      review,
    },
  });
});

module.exports = {
  createReview,
  getProductReviews,
  updateReview,
  deleteReview,
  getAllReviews,
  approveReview,
  replyToReview,
};

