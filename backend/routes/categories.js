const express = require('express');
const pool = require('../config/db');
const  {ensureAuth}  = require('../middleware/auth');

console.log("✅ Category routes loaded");

const router = express.Router();

// Apply authentication middleware
router.use(ensureAuth);

// 🟢 Create Category
router.post('/createCategory', async (req, res) => {
  try {
    const { name } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'name required' });
    }
    const normalizedName = name.toLowerCase();

    const existing = await pool.query(
      'SELECT * FROM categories WHERE LOWER(name) = $1',
      [normalizedName]
    );

    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'Category already exists' });
    }
    const result = await pool.query(
      'INSERT INTO categories (name) VALUES ($1) RETURNING *',
      [name]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Error creating category:', err);
    res.status(500).json({ error: 'Category already exists' });
  }
});

// 🟢 Get All Categories
router.get('/getAllCategory', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM categories ORDER BY name');
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching categories:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// 🟢 Get Category by ID
router.get('/getCategoryById/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM categories WHERE id=$1', [
      req.params.id,
    ]);

    if (!result.rows.length) {
      return res.status(404).json({ error: 'Not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Error fetching category by ID:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// 🟢 Update Category
router.put('/updateCategory/:id', async (req, res) => {
  try {
    const { name } = req.body;

    const result = await pool.query(
      'UPDATE categories SET name=$1, updated_at=now() WHERE id=$2 RETURNING *',
      [name, req.params.id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ error: 'Not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Error updating category:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// 🟢 Delete Category
router.delete('/deleteCategory/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM categories WHERE id=$1', [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    console.error('Error deleting category:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
