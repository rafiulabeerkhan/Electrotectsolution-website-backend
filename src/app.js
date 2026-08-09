const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const compression = require('compression');

const authRoutes = require('./routes/auth.routes');
const productRoutes = require('./routes/product.routes');
const errorMiddleware = require('./middlewares/error.middleware');
const setupSwagger = require('./config/swagger');

const app = express();

// Static Files (Serve before security headers to allow cross-origin image loading)
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Security and Utility Middlewares
app.use(helmet());
app.use(cors());
app.use(compression());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Swagger Documentation UI
setupSwagger(app);

// Health Check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', message: 'Server is running' });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/users', require('./routes/user.routes'));
app.use('/api/documents', require('./routes/document.routes'));
app.use('/api/clients', require('./routes/client.routes'));
app.use('/api/dashboard', require('./routes/dashboard.routes'));

// 404 Route Handler
app.use((req, res, next) => {
  const error = new Error(`Route ${req.originalUrl} Not Found`);
  error.statusCode = 404;
  next(error);
});

// Centralized Error Handling Middleware
app.use(errorMiddleware);

module.exports = app;
