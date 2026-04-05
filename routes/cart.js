const express = require('express');
const pool = require('../db');
const authenticateToken = require('./auth');

const router = express.Router();

// All cart routes require login
router.use(authenticateToken);


/**
 * @swagger
 * /api/cart:
 *   get:
 *     summary: Get user's cart
 *     description: Retrieve the shopping cart for the logged-in user
 *     responses:
 *       200:
 *         description: List of items in the cart
 *       500:
 *         description: Server error
 */

// GET user's cart
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT p.id, p.name, p.price, ci.quantity 
      FROM cart_items ci
      JOIN products p ON ci.product_id = p.id
      JOIN carts c ON ci.cart_id = c.id
      WHERE c.user_id = $1
    `, [req.user.id]);

    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});


/**
 * @swagger
 * /api/cart:
 *   post:
 *     summary: Add item to cart
 *     description: Add a product to the logged-in user's shopping cart
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               product_id:
 *                 type: string
 *               quantity:
 *                 type: number
 *     responses:
 *       200:
 *         description: Item added to cart
 *       500:
 *         description: Server error
 */
// ADD item to cart
router.post('/', async (req, res) => {
  const { product_id, quantity = 1 } = req.body;

  try {
    // Get or create user's cart
    let cartResult = await pool.query(
      'SELECT id FROM carts WHERE user_id = $1 LIMIT 1',
      [req.user.id]
    );

    let cartId;
    if (cartResult.rows.length === 0) {
      const newCart = await pool.query(
        'INSERT INTO carts (user_id) VALUES ($1) RETURNING id',
        [req.user.id]
      );
      cartId = newCart.rows[0].id;
    } else {
      cartId = cartResult.rows[0].id;
    }

    // Add or update item in cart
    await pool.query(`
      INSERT INTO cart_items (cart_id, product_id, quantity)
      VALUES ($1, $2, $3)
      ON CONFLICT (cart_id, product_id)
      DO UPDATE SET quantity = cart_items.quantity + $3
    `, [cartId, product_id, quantity]);

    res.json({ message: 'Item added to cart' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});


/**
 * @swagger
 * /api/cart/{productId}:
 *   delete:
 *     summary: Remove item from cart
 *     description: Remove a product from the logged-in user's shopping cart
 *     parameters:
 *       - in: path
 *         name: productId
 *         schema:
 *           type: string
 *         required: true
 *         description: The product ID to remove from the cart
 *     responses:
 *       200:
 *         description: Item removed from cart
 *       500:
 *         description: Server error
 */

// REMOVE item from cart
router.delete('/:productId', async (req, res) => {
  const { productId } = req.params;

  try {
    await pool.query(`
      DELETE FROM cart_items 
      WHERE cart_id = (SELECT id FROM carts WHERE user_id = $1)
      AND product_id = $2
    `, [req.user.id, productId]);

    res.json({ message: 'Item removed from cart' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;