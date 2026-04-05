const express = require('express');
const pool = require('../db');
const authenticateToken = require('./auth');

const router = express.Router();
router.use(authenticateToken);

// ==================== CHECKOUT ====================
// POST /api/orders/checkout
router.post('/checkout', async (req, res) => {
  try {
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

    let total = 0;
    for (let item of cartItems.rows) {
      total += parseFloat(item.price) * item.quantity;
    }

    const orderResult = await pool.query(
      `INSERT INTO orders (user_id, total, status)
       VALUES ($1, $2, 'completed')
       RETURNING id, total, created_at`,
      [req.user.id, total]
    );

    const orderId = orderResult.rows[0].id;

    for (let item of cartItems.rows) {
      await pool.query(
        `INSERT INTO order_items (order_id, product_id, quantity, price_at_time)
         VALUES ($1, $2, $3, $4)`,
        [orderId, item.product_id, item.quantity, item.price]
      );
    }

    // Clear cart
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

// ==================== ORDER HISTORY ====================
// GET /api/orders → All orders for logged-in user
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT id, total, status, created_at
      FROM orders
      WHERE user_id = $1
      ORDER BY created_at DESC
    `, [req.user.id]);

    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/orders/:id → Details of one specific order
router.get('/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const orderResult = await pool.query(`
      SELECT id, total, status, created_at
      FROM orders
      WHERE id = $1 AND user_id = $2
    `, [id, req.user.id]);

    if (orderResult.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    const itemsResult = await pool.query(`
      SELECT oi.quantity, oi.price_at_time, p.name
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      WHERE oi.order_id = $1
    `, [id]);

    res.json({
      order: orderResult.rows[0],
      items: itemsResult.rows
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;