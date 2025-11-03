const dotenv = require('dotenv');
const mongoose = require('mongoose');
const app = require('./app');
require("dotenv").config();

// Load environment variables
dotenv.config({ path: './.env' });

const port = process.env.PORT || 3000;

// Database connection
mongoose.connect(process.env.DATABASE, {
  useNewUrlParser: true,
  useUnifiedTopology: true
}).then(() => {
  console.log('✅ Database connection successful');
}).catch(err => {
  console.error('❌ Database connection error:', err);
  process.exit(1);
});

// Start server
const server = app.listen(port, () => {
  console.log(`🚀 Server running on port ${port}...`);
  console.log(`🌐 URL: http://localhost:${port}`);
});

app.get('/', (req, res) => {
  res.send('Hello World!')
})

// Handle unexpected errors
process.on('unhandledRejection', (err) => {
  console.error('❌ Unhandled rejection:', err);
  server.close(() => {
    process.exit(1);
  });
});

process.on('SIGTERM', () => {
  console.log('🛑 Received SIGTERM. Shutting down server...');
  server.close(() => {
    console.log('✅ Server closed successfully');
    process.exit(0);
  });
});