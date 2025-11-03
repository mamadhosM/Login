const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true,
  },
  name: String,
  sku: String,
  quantity: {
    type: Number,
    required: true,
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

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      unique: true,
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    items: [orderItemSchema],
    shippingAddress: {
      title: String,
      firstName: String,
      lastName: String,
      phone: String,
      province: String,
      city: String,
      postalCode: String,
      addressLine1: String,
      addressLine2: String,
    },
    billingAddress: {
      firstName: String,
      lastName: String,
      phone: String,
      province: String,
      city: String,
      postalCode: String,
      addressLine1: String,
      addressLine2: String,
    },
    pricing: {
      subtotal: {
        type: Number,
        required: true,
      },
      shippingCost: {
        type: Number,
        default: 0,
      },
      taxAmount: {
        type: Number,
        default: 0,
      },
      discountAmount: {
        type: Number,
        default: 0,
      },
      total: {
        type: Number,
        required: true,
      },
    },
    coupon: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Coupon",
    },
    couponCode: String,
    paymentMethod: {
      type: String,
      enum: ["cash", "card", "online"],
      default: "online",
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
    },
    paymentIntentId: String,
    transactionId: String,
    orderStatus: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "processing",
        "shipped",
        "delivered",
        "cancelled",
        "returned",
      ],
      default: "pending",
    },
    trackingNumber: String,
    notes: String,
    estimatedDelivery: Date,
    shippedAt: Date,
    deliveredAt: Date,
  },
  { timestamps: true }
);

// Virtual for status timeline
orderSchema.virtual("statusHistory", {
  ref: "OrderStatusHistory",
  localField: "_id",
  foreignField: "order",
});

// Indexes
orderSchema.index({ user: 1 });
orderSchema.index({ orderNumber: 1 });
orderSchema.index({ orderStatus: 1 });
orderSchema.index({ paymentStatus: 1 });
orderSchema.index({ createdAt: -1 });
orderSchema.index({ trackingNumber: 1 });

// Generate order number before save
orderSchema.pre("save", function (next) {
  if (this.isNew && !this.orderNumber) {
    const prefix = "ORD";
    const timestamp = Date.now().toString().slice(-8);
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, "0");
    this.orderNumber = `${prefix}${timestamp}${random}`;
  }
  next();
});

const Order = mongoose.model("Order", orderSchema);
module.exports = Order;

