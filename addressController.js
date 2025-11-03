const Address = require("../Models/Address");
const AppError = require("../utils/appError");
const catchAsync = require("../utils/catchAsync");

const getMyAddresses = catchAsync(async (req, res, next) => {
  const addresses = await Address.find({ user: req.user.id, isActive: true })
    .sort("-isDefault");

  res.status(200).json({
    status: "success",
    results: addresses.length,
    data: {
      addresses,
    },
  });
});

const getAddress = catchAsync(async (req, res, next) => {
  const address = await Address.findOne({
    _id: req.params.id,
    user: req.user.id,
  });

  if (!address) {
    return next(new AppError("Address not found.", 404));
  }

  res.status(200).json({
    status: "success",
    data: {
      address,
    },
  });
});

const createAddress = catchAsync(async (req, res, next) => {
  const addressData = { ...req.body, user: req.user.id };
  
  // If this is the first address, set it as default
  const addressCount = await Address.countDocuments({ user: req.user.id });
  if (addressCount === 0) {
    addressData.isDefault = true;
  }

  const address = await Address.create(addressData);

  res.status(201).json({
    status: "success",
    message: "Address added successfully.",
    data: {
      address,
    },
  });
});

const updateAddress = catchAsync(async (req, res, next) => {
  const address = await Address.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id },
    req.body,
    { new: true, runValidators: true }
  );

  if (!address) {
    return next(new AppError("Address not found.", 404));
  }

  res.status(200).json({
    status: "success",
    message: "Address updated successfully.",
    data: {
      address,
    },
  });
});

const deleteAddress = catchAsync(async (req, res, next) => {
  const address = await Address.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id },
    { isActive: false },
    { new: true }
  );

  if (!address) {
    return next(new AppError("Address not found.", 404));
  }

  res.status(200).json({
    status: "success",
    message: "Address deleted successfully.",
  });
});

const setDefaultAddress = catchAsync(async (req, res, next) => {
  const address = await Address.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id },
    { isDefault: true },
    { new: true }
  );

  if (!address) {
    return next(new AppError("Address not found.", 404));
  }

  res.status(200).json({
    status: "success",
    message: "Default address updated.",
    data: {
      address,
    },
  });
});

module.exports = {
  getMyAddresses,
  getAddress,
  createAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
};

