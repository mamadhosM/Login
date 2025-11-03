const fs = require('fs');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

const Category = require('../../Models/Category');
const Product = require('../../Models/Product');
const Coupon = require('../../Models/Coupon');

// Load environment variables from project root
dotenv.config({ path: `${__dirname}/../../.env` });

// Read JSON files
const categories = JSON.parse(fs.readFileSync(`${__dirname}/categories.json`, 'utf-8'));
const products = JSON.parse(fs.readFileSync(`${__dirname}/products.json`, 'utf-8'));
const coupons = JSON.parse(fs.readFileSync(`${__dirname}/coupons.json`, 'utf-8'));

// Connect to database
mongoose.connect(process.env.DATABASE, {
  useNewUrlParser: true,
  useUnifiedTopology: true
}).then(() => {
  console.log('✅ Database connected successfully!');
}).catch(err => {
  console.error('❌ Database connection error:', err);
  process.exit(1);
});

// Import function
const importData = async () => {
  try {
    // Import Categories
    console.log('📦 Importing categories...');
    const categoryMap = {};
    
    for (const catData of categories) {
      const category = await Category.create(catData);
      categoryMap[category.name] = category._id;
      console.log(`  ✓ Created category: ${category.name}`);
      
      // If has parent, update it
      if (catData.parentCategory) {
        const parentId = categoryMap[catData.parentCategory];
        if (parentId) {
          category.parentCategory = parentId;
          await category.save();
        }
      }
    }
    
    // Import Products
    console.log('\n📦 Importing products...');
    for (const prodData of products) {
      // Map category name to ID
      if (prodData.category && categoryMap[prodData.category]) {
        prodData.category = categoryMap[prodData.category];
      }
      
      const product = await Product.create(prodData);
      console.log(`  ✓ Created product: ${product.name}`);
    }
    
    // Import Coupons
    console.log('\n📦 Importing coupons...');
    for (const couponData of coupons) {
      const coupon = await Coupon.create(couponData);
      console.log(`  ✓ Created coupon: ${coupon.code}`);
    }
    
    console.log('\n🎉 All data imported successfully!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Error importing data:', err);
    process.exit(1);
  }
};

// Delete function
const deleteData = async () => {
  try {
    await Category.deleteMany();
    await Product.deleteMany();
    await Coupon.deleteMany();
    
    console.log('🗑️  All data deleted successfully!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Error deleting data:', err);
    process.exit(1);
  }
};

// Run import or delete based on command line argument
if (process.argv[2] === '--import') {
  importData();
} else if (process.argv[2] === '--delete') {
  deleteData();
} else {
  console.log('Usage: node import-shop-data.js [--import|--delete]');
  process.exit(0);
}

