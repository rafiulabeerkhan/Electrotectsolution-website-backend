require('dotenv').config();
const app = require('./app');
const { initUserTable } = require('./services/user.service');
const { initProductTable } = require('./services/product.service');
const { initDocumentTable } = require('./services/document.service');
const { initClientTable } = require('./services/client.service');

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, async () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  // Initialize DB tables and initial admin seed
  try {
    await initUserTable();
    await initProductTable();
    await initDocumentTable();
    await initClientTable();
    console.log('All database tables initialized');
  } catch (err) {
    console.error('Error initializing database tables:', err);
  }
});

// Handle unhandled promise rejections for test
process.on('unhandledRejection', (err) => {
  console.error('Unhandled Rejection Error:', err);
  server.close(() => process.exit(1));
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception Error:', err);
  process.exit(1);
});
