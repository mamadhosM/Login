const Order = require("../Models/Order");
const Cart = require("../Models/Cart");
const Product = require("../Models/Product");
const Coupon = require("../Models/Coupon");
const AppError = require("../utils/appError");
const catchAsync = require("../utils/catchAsync");
const APIFeatures = require("../Utils/apiFeatures");

const createOrder = catchAsync(async (req, res, next) => {
  const { shippingAddress, paymentMethod, notes } = req.body;

  // Get user's cart
  const cart = await Cart.findOne({ user: req.user.id }).populate("items.product");
  if (!cart || cart.items.length === 0) {
    return next(new AppError("Cart is empty.", 400));
  }

  // Calculate pricing
  const pricing = {
    subtotal: cart.totalPrice,
    shippingCost: 0, // Can be calculated based on shipping options
    taxAmount: 0, // Can be calculated based on location
    discountAmount: 0,
    total: cart.totalPrice,
  };

  // Apply coupon discount if exists
  if (cart.coupon) {
    const coupon = await Coupon.findById(cart.coupon);
    if (coupon && coupon.isValid) {
      let discountAmount = 0;
      if (coupon.type === "percentage") {
        discountAmount = (cart.totalPrice * coupon.value) / 100;
        if (coupon.maximumDiscount) {
          discountAmount = Math.min(discountAmount, coupon.maximumDiscount);
        }
      } else {
        discountAmount = coupon.value;
      }
      pricing.discountAmount = discountAmount;
      pricing.total = cart.totalPrice - discountAmount;
    }
  }

  // Create order
  const order = await Order.create({
    user: req.user.id,
    items: cart.items.map((item) => ({
      product: item.product._id,
      name: item.product.name,
      sku: item.product.sku,
      quantity: item.quantity,
      variant: item.variant,
      priceAtTime: item.priceAtTime,
      totalPrice: item.totalPrice,
    })),
    shippingAddress,
    billingAddress: shippingAddress, // Can be different
    pricing,
    coupon: cart.coupon,
    couponCode: cart.coupon ? (await Coupon.findById(cart.coupon)).code : undefined,
    paymentMethod: paymentMethod || "online",
    notes,
  });

  // Update product stock
  for (const item of cart.items) {
    await Product.findByIdAndUpdate(item.product._id, {
      $inc: { stock: -item.quantity, sellCount: item.quantity },
    });
  }

  // Update coupon usage
  if (cart.coupon) {
    await Coupon.findByIdAndUpdate(cart.coupon, {
      $inc: { usedCount: 1 },
    });
  }

  // Clear cart
  cart.items = [];
  cart.coupon = undefined;
  cart.discountedPrice = 0;
  cart.finalPrice = 0;
  await cart.save();

  // Populate order data
  await order.populate({
    path: "items.product",
    select: "name images slug",
  });

  res.status(201).json({
    status: "success",
    message: "Order created successfully.",
    data: {
      order,
    },
  });
});

const getMyOrders = catchAsync(async (req, res, next) => {
  const features = new APIFeatures(
    Order.find({ user: req.user.id }),
    req.query
  )
    .filter()
    .sort()
    .paginate();

  const orders = await features.query.populate({
    path: "items.product",
    select: "name images slug",
  });

  res.status(200).json({
    status: "success",
    results: orders.length,
    data: {
      orders,
    },
  });
});

const getOrder = catchAsync(async (req, res, next) => {
  const order = await Order.findOne({
    orderNumber: req.params.orderNumber,
    user: req.user.id,
  }).populate({
    path: "items.product",
    select: "name images slug",
  });

  if (!order) {
    return next(new AppError("Order not found.", 404));
  }

  res.status(200).json({
    status: "success",
    data: {
      order,
    },
  });
});

const updateOrderStatus = catchAsync(async (req, res, next) => {
  const { status, trackingNumber } = req.body;

  const order = await Order.findOne({ orderNumber: req.params.orderNumber });

  if (!order) {
    return next(new AppError("Order not found.", 404));
  }

  order.orderStatus = status;
  if (trackingNumber) {
    order.trackingNumber = trackingNumber;
  }

  if (status === "shipped") {
    order.shippedAt = new Date();
  } else if (status === "delivered") {
    order.deliveredAt = new Date();
  }

  await order.save();

  res.status(200).json({
    status: "success",
    message: "Order status updated.",
    data: {
      order,
    },
  });
});

const cancelOrder = catchAsync(async (req, res, next) => {
  const order = await Order.findOne({
    orderNumber: req.params.orderNumber,
    user: req.user.id,
  });

  if (!order) {
    return next(new AppError("Order not found.", 404));
  }

  if (order.orderStatus === "delivered" || order.orderStatus === "cancelled") {
    return next(new AppError("Cannot cancel this order.", 400));
  }

  // Restore product stock
  for (const item of order.items) {
    await Product.findByIdAndUpdate(item.product, {
      $inc: { stock: item.quantity, sellCount: -item.quantity },
    });
  }

  // Restore coupon usage if exists
  if (order.coupon) {
    await Coupon.findByIdAndUpdate(order.coupon, {
      $inc: { usedCount: -1 },
    });
  }

  order.orderStatus = "cancelled";
  await order.save();

  res.status(200).json({
    status: "success",
    message: "Order cancelled successfully.",
    data: {
      order,
    },
  });
});

const getAllOrders = catchAsync(async (req, res, next) => {
  const features = new APIFeatures(Order.find(), req.query)
    .filter()
    .sort()
    .paginate();

  const orders = await features.query.populate({
    path: "items.product user",
    select: "name images slug name email",
  });

  res.status(200).json({
    status: "success",
    results: orders.length,
    data: {
      orders,
    },
  });
});

module.exports = {
  createOrder,
  getMyOrders,
  getOrder,
  updateOrderStatus,
  cancelOrder,
  getAllOrders,
};

