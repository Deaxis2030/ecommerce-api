const express = require('express');
const pool = require('../db');
const authenticateToken = require('./auth');

const router = express.Router();
router.use(authenticateToken);

// POST /api/orders/checkout  → Place order from current cart
router.post('/checkout', async (req, res) => {
  try {
    // 1. Get user's cart items with product prices
    const cartItems = await pool.query(`
      SELECT ci.product_id, ci.quantity, p.price, p.name
      FROM cart_items ci
      JOIN products p ON ci.product_id = p.id
      JOIN carts c ON ci.cart_id = c.id
      WHERE c.user_id = $1
    `, [req.user.id]);

    if (cartItems.rows.length === 0) {
      return res.status(400).json({ error: 'Cart is empty' });
    }

    // 2. Calculate total
    let total = 0;
    for (let item of cartItems.rows) {
      total += parseFloat(item.price) * item.quantity;
    }

    // 3. Create new order
    const orderResult = await pool.query(
      `INSERT INTO orders (user_id, total, status)
       VALUES ($1, $2, 'completed')
       RETURNING id, total, created_at`,
      [req.user.id, total]
    );

    const orderId = orderResult.rows[0].id;

    // 4. Move cart items into order_items
    for (let item of cartItems.rows) {
      await pool.query(
        `INSERT INTO order_items (order_id, product_id, quantity, price_at_time)
         VALUES ($1, $2, $3, $4)`,
        [orderId, item.product_id, item.quantity, item.price]
      );
    }

    // 5. Clear the user's cart
    await pool.query(
      `DELETE FROM cart_items 
       WHERE cart_id = (SELECT id FROM carts WHERE user_id = $1)`,
      [req.user.id]
    );

    res.status(201).json({
      message: 'Order placed successfully!',
      order: orderResult.rows[0],
      items: cartItems.rows
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;