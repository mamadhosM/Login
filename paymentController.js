const Cart = require("../Models/Cart");
const Order = require("../Models/Order");
const Product = require("../Models/Product");
const Coupon = require("../Models/Coupon");
const AppError = require("../utils/appError");
const catchAsync = require("../utils/catchAsync");

// Simple payment processing (you can integrate with real payment gateway later)
const createPaymentIntent = catchAsync(async (req, res, next) => {
  const { shippingAddress, paymentMethod } = req.body;

  // Get user's cart
  const cart = await Cart.findOne({ user: req.user.id }).populate("items.product");
  if (!cart || cart.items.length === 0) {
    return next(new AppError("Cart is empty.", 400));
  }

  // Calculate total
  const totalAmount = cart.finalPrice || cart.totalPrice;

  // For demo purposes, create a mock payment intent
  const paymentIntent = {
    id: "pi_" + Date.now(),
    client_secret: "sk_test_" + Math.random().toString(36).substring(7),
    amount: totalAmount,
    status: "requires_payment_method",
  };

  res.status(200).json({
    status: "success",
    message: "Payment intent created.",
    data: {
      paymentIntent,
    },
  });
});

const confirmPayment = catchAsync(async (req, res, next) => {
  const { paymentIntentId, shippingAddress, paymentMethod, notes } = req.body;

  if (!paymentIntentId) {
    return next(new AppError("Payment intent ID is required.", 400));
  }

  // Get user's cart
  const cart = await Cart.findOne({ user: req.user.id }).populate("items.product");
  if (!cart || cart.items.length === 0) {
    return next(new AppError("Cart is empty.", 400));
  }

  // For demo, we'll just create the order
  const pricing = {
    subtotal: cart.totalPrice,
    shippingCost: 0,
    taxAmount: 0,
    discountAmount: 0,
    total: cart.finalPrice || cart.totalPrice,
  };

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
    billingAddress: shippingAddress,
    pricing,
    coupon: cart.coupon,
    couponCode: cart.coupon ? (await Coupon.findById(cart.coupon)).code : undefined,
    paymentMethod: paymentMethod || "online",
    paymentStatus: "paid",
    transactionId: paymentIntentId,
    notes,
  });

  // Update product stock
  for (const item of cart.items) {
    await Product.findByIdAndUpdate(item.product._id, {
      $inc: { stock: -item.quantity, sellCount: item.quantity },
    });
  }

  // Clear cart
  cart.items = [];
  cart.coupon = undefined;
  cart.discountedPrice = 0;
  cart.finalPrice = 0;
  await cart.save();

  await order.populate({
    path: "items.product",
    select: "name images slug",
  });

  res.status(201).json({
    status: "success",
    message: "Payment confirmed and order created successfully.",
    data: {
      order,
    },
  });
});

module.exports = {
  createPaymentIntent,
  confirmPayment,
};

