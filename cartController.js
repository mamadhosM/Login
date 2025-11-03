const Cart = require("../Models/Cart");
const Product = require("../Models/Product");
const Coupon = require("../Models/Coupon");
const AppError = require("../utils/appError");
const catchAsync = require("../utils/catchAsync");

const getMyCart = catchAsync(async (req, res, next) => {
  let cart = await Cart.findOne({ user: req.user.id }).populate({
    path: "items.product",
    select: "name price images stock slug",
  });

  if (!cart) {
    cart = await Cart.create({ user: req.user.id });
  }

  res.status(200).json({
    status: "success",
    data: {
      cart,
    },
  });
});

const addToCart = catchAsync(async (req, res, next) => {
  const { productId, quantity = 1, variant } = req.body;

  const product = await Product.findById(productId);
  if (!product || !product.isActive) {
    return next(new AppError("Product not found or inactive.", 404));
  }

  if (product.stock < quantity) {
    return next(new AppError("Insufficient stock available.", 400));
  }

  let cart = await Cart.findOne({ user: req.user.id });

  if (!cart) {
    cart = await Cart.create({ user: req.user.id });
  }

  // Check if item already exists in cart
  const existingItemIndex = cart.items.findIndex(
    (item) =>
      item.product.toString() === productId &&
      JSON.stringify(item.variant) === JSON.stringify(variant || {})
  );

  if (existingItemIndex > -1) {
    // Update quantity
    const newQuantity = cart.items[existingItemIndex].quantity + quantity;
    
    if (product.stock < newQuantity) {
      return next(new AppError("Insufficient stock available.", 400));
    }
    
    cart.items[existingItemIndex].quantity = newQuantity;
    cart.items[existingItemIndex].totalPrice =
      cart.items[existingItemIndex].priceAtTime * newQuantity;
  } else {
    // Add new item
    cart.items.push({
      product: productId,
      quantity,
      variant: variant || {},
      priceAtTime: product.price,
      totalPrice: product.price * quantity,
    });
  }

  await cart.save();
  await cart.populate({
    path: "items.product",
    select: "name price images stock slug",
  });

  res.status(200).json({
    status: "success",
    message: "Item added to cart.",
    data: {
      cart,
    },
  });
});

const updateCartItem = catchAsync(async (req, res, next) => {
  const { quantity } = req.body;
  const itemId = req.params.itemId;

  if (quantity < 1) {
    return next(new AppError("Quantity must be at least 1.", 400));
  }

  const cart = await Cart.findOne({ user: req.user.id });
  if (!cart) {
    return next(new AppError("Cart not found.", 404));
  }

  const item = cart.items.id(itemId);
  if (!item) {
    return next(new AppError("Item not found in cart.", 404));
  }

  const product = await Product.findById(item.product);
  if (!product || !product.isActive) {
    return next(new AppError("Product not found or inactive.", 404));
  }

  if (product.stock < quantity) {
    return next(new AppError("Insufficient stock available.", 400));
  }

  item.quantity = quantity;
  item.totalPrice = item.priceAtTime * quantity;

  await cart.save();
  await cart.populate({
    path: "items.product",
    select: "name price images stock slug",
  });

  res.status(200).json({
    status: "success",
    message: "Cart updated.",
    data: {
      cart,
    },
  });
});

const removeFromCart = catchAsync(async (req, res, next) => {
  const itemId = req.params.itemId;

  const cart = await Cart.findOne({ user: req.user.id });
  if (!cart) {
    return next(new AppError("Cart not found.", 404));
  }

  const item = cart.items.id(itemId);
  if (!item) {
    return next(new AppError("Item not found in cart.", 404));
  }

  cart.items.pull(itemId);
  await cart.save();

  await cart.populate({
    path: "items.product",
    select: "name price images stock slug",
  });

  res.status(200).json({
    status: "success",
    message: "Item removed from cart.",
    data: {
      cart,
    },
  });
});

const clearCart = catchAsync(async (req, res, next) => {
  const cart = await Cart.findOne({ user: req.user.id });
  if (!cart) {
    return next(new AppError("Cart not found.", 404));
  }

  cart.items = [];
  cart.coupon = undefined;
  cart.discountedPrice = 0;
  
  await cart.save();

  res.status(200).json({
    status: "success",
    message: "Cart cleared.",
    data: {
      cart,
    },
  });
});

const applyCoupon = catchAsync(async (req, res, next) => {
  const { couponCode } = req.body;

  const coupon = await Coupon.findOne({
    code: couponCode.toUpperCase(),
    isActive: true,
  });

  if (!coupon) {
    return next(new AppError("Invalid or inactive coupon code.", 400));
  }

  // Check if coupon is valid
  if (!coupon.isValid) {
    return next(new AppError("Coupon has expired or reached usage limit.", 400));
  }

  const cart = await Cart.findOne({ user: req.user.id }).populate("items.product");
  if (!cart || cart.items.length === 0) {
    return next(new AppError("Cart is empty.", 400));
  }

  // Check minimum purchase
  if (cart.totalPrice < coupon.minimumPurchase) {
    return next(
      new AppError(
        `Minimum purchase of ${coupon.minimumPurchase} required to use this coupon.`,
        400
      )
    );
  }

  // Calculate discount
  let discountAmount = 0;
  if (coupon.type === "percentage") {
    discountAmount = (cart.totalPrice * coupon.value) / 100;
    if (coupon.maximumDiscount) {
      discountAmount = Math.min(discountAmount, coupon.maximumDiscount);
    }
  } else {
    discountAmount = coupon.value;
  }

  cart.coupon = coupon._id;
  cart.discountedPrice = cart.totalPrice - discountAmount;
  cart.finalPrice = cart.discountedPrice;
  
  await cart.save();

  await cart.populate({
    path: "items.product",
    select: "name price images stock slug",
  });

  res.status(200).json({
    status: "success",
    message: "Coupon applied successfully.",
    data: {
      cart,
      discountAmount,
    },
  });
});

const removeCoupon = catchAsync(async (req, res, next) => {
  const cart = await Cart.findOne({ user: req.user.id });
  if (!cart) {
    return next(new AppError("Cart not found.", 404));
  }

  cart.coupon = undefined;
  cart.discountedPrice = 0;
  cart.finalPrice = cart.totalPrice;
  
  await cart.save();

  await cart.populate({
    path: "items.product",
    select: "name price images stock slug",
  });

  res.status(200).json({
    status: "success",
    message: "Coupon removed.",
    data: {
      cart,
    },
  });
});

module.exports = {
  getMyCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
  applyCoupon,
  removeCoupon,
};

