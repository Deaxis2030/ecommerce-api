const express = require('express');
const pool = require('../db');

const router = express.Router();

/**
 * @swagger
 * /api/products:
 *   get:
 *     summary: Get all dungeon drop items
 *     description: Returns the full list of products in the store
 *     responses:
 *       200:
 *         description: List of all products
 */
// GET all products (the store shelf)
router.get('/', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM products ORDER BY id');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});


/** * @swagger
 * /api/products/{id}:
 *   get:
 *    summary: Get one product by ID
 *    description: Retrieve details of a specific product by its ID
 *    parameters:
 *      - in: path
 *        name: id
 *        required: true
 *        schema:
 *          type: string
 *    responses:
 *      200:
 *        description: Product details
 *      404:
 *        description: Product not found
 */
// GET one product by ID
router.get('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query('SELECT * FROM products WHERE id = $1', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;