const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const pool = require('./db');   // ← Add this line
const userRoutes = require('./routes/users');
const productRoutes = require('./routes/products');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());           // Allows us to read JSON data
app.use(express.urlencoded({ extended: true }));
app.use('/api/users', userRoutes);
app.use('/api/products', productRoutes);
// Basic test route
app.get('/', (req, res) => {
  res.json({ message: 'E-Commerce API is running! 🚀' });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});