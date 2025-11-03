const mongoose = require("mongoose");

const cartItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
  },
  variant: {
    name: String,
    value: String,
  },
  priceAtTime: {
    type: Number,
    required: true,
  },
  totalPrice: {
    type: Number,
    required: true,
  },
});

const cartSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    items: [cartItemSchema],
    coupon: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Coupon",
    },
    totalPrice: {
      type: Number,
      default: 0,
    },
    discountedPrice: {
      type: Number,
      default: 0,
    },
    finalPrice: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

// Calculate totals before save
cartSchema.pre("save", function (next) {
  let total = 0;
  this.items.forEach((item) => {
    total += item.totalPrice;
  });
  this.totalPrice = total;
  
  // Calculate final price with coupon discount
  if (this.coupon) {
    // Will be calculated by controller
    this.finalPrice = this.discountedPrice || this.totalPrice;
  } else {
    this.finalPrice = this.totalPrice;
  }
  
  next();
});

const Cart = mongoose.model("Cart", cartSchema);
module.exports = Cart;

