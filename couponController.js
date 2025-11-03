const Coupon = require("../Models/Coupon");
const AppError = require("../utils/appError");
const catchAsync = require("../utils/catchAsync");
const APIFeatures = require("../Utils/apiFeatures");

const getAllCoupons = catchAsync(async (req, res, next) => {
  const features = new APIFeatures(Coupon.find(), req.query)
    .filter()
    .sort()
    .paginate();

  const coupons = await features.query;

  res.status(200).json({
    status: "success",
    results: coupons.length,
    data: {
      coupons,
    },
  });
});

const getPublicCoupons = catchAsync(async (req, res, next) => {
  const coupons = await Coupon.find({
    isActive: true,
    isPublic: true,
    validFrom: { $lte: new Date() },
    validUntil: { $gte: new Date() },
  });

  res.status(200).json({
    status: "success",
    results: coupons.length,
    data: {
      coupons,
    },
  });
});

const getCoupon = catchAsync(async (req, res, next) => {
  const coupon = await Coupon.findById(req.params.id);

  if (!coupon) {
    return next(new AppError("Coupon not found.", 404));
  }

  res.status(200).json({
    status: "success",
    data: {
      coupon,
    },
  });
});

const createCoupon = catchAsync(async (req, res, next) => {
  const couponData = { ...req.body, createdBy: req.user.id };
  const coupon = await Coupon.create(couponData);

  res.status(201).json({
    status: "success",
    message: "Coupon created successfully.",
    data: {
      coupon,
    },
  });
});

const updateCoupon = catchAsync(async (req, res, next) => {
  const coupon = await Coupon.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true, runValidators: true }
  );

  if (!coupon) {
    return next(new AppError("Coupon not found.", 404));
  }

  res.status(200).json({
    status: "success",
    message: "Coupon updated successfully.",
    data: {
      coupon,
    },
  });
});

const deleteCoupon = catchAsync(async (req, res, next) => {
  const coupon = await Coupon.findByIdAndDelete(req.params.id);

  if (!coupon) {
    return next(new AppError("Coupon not found.", 404));
  }

  res.status(200).json({
    status: "success",
    message: "Coupon deleted successfully.",
  });
});

const validateCoupon = catchAsync(async (req, res, next) => {
  const { code, cartTotal } = req.body;

  const coupon = await Coupon.findOne({
    code: code.toUpperCase(),
    isActive: true,
  });

  if (!coupon) {
    return next(new AppError("Invalid coupon code.", 400));
  }

  if (!coupon.isValid) {
    return next(new AppError("Coupon has expired or reached usage limit.", 400));
  }

  if (cartTotal < coupon.minimumPurchase) {
    return next(
      new AppError(
        `Minimum purchase of ${coupon.minimumPurchase} required.`,
        400
      )
    );
  }

  // Calculate discount
  let discountAmount = 0;
  if (coupon.type === "percentage") {
    discountAmount = (cartTotal * coupon.value) / 100;
    if (coupon.maximumDiscount) {
      discountAmount = Math.min(discountAmount, coupon.maximumDiscount);
    }
  } else {
    discountAmount = coupon.value;
  }

  const finalPrice = cartTotal - discountAmount;

  res.status(200).json({
    status: "success",
    data: {
      coupon: {
        code: coupon.code,
        name: coupon.name,
        type: coupon.type,
        value: coupon.value,
      },
      discountAmount,
      finalPrice,
    },
  });
});

module.exports = {
  getAllCoupons,
  getPublicCoupons,
  getCoupon,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  validateCoupon,
};

