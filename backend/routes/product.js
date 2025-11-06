const express = require('express');
const pool = require('../config/db');
const { ensureAuth } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const { Parser } = require('json2csv');
const csv = require('csv-parser');
const ExcelJS = require('exceljs');

const fs = require('fs');
const router = express.Router();
router.use(ensureAuth);
console.log("✅ Product routes loaded");

// Multer setup
const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, '..', 'uploads');

// Create directory if it doesn't exist
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
  console.log('📁 Created upload directory at:', uploadDir);
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`)
});
const upload = multer({ storage });

// Create product
router.post('/', async (req, res) => {
  try {
    const { name, price, image_url, category_id } = req.body;
    const result = await pool.query(
      'INSERT INTO products (name, price, image_url, category_id) VALUES ($1, $2, $3, $4) RETURNING *',
      [name, price || 0, image_url || null, category_id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database insert failed' });
  }
});
router.get('/report', async (req, res) => {
  try {
    const format = req.query.format || 'csv';
    const result = await pool.query(`
      SELECT 
        c.name AS category_name,
        p.name AS product_name,
        p.price,
        p.image_url
      FROM products p
      JOIN categories c ON p.category_id = c.id
      ORDER BY c.name, p.name
    `);

    const data = result.rows;

    // ✅ CSV format
    if (format === 'csv') {
      const fields = ['category_name', 'product_name', 'price', 'image_url'];
      const parser = new Parser({ fields });
      const csv = parser.parse(data);

      res.header('Content-Type', 'text/csv');
      res.attachment('products_report.csv');
      return res.send(csv);
    }

    // ✅ XLSX format
    if (format === 'xlsx') {
      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet('Products');

      sheet.columns = [
        { header: 'Category', key: 'category_name', width: 20 },
        { header: 'Product Name', key: 'product_name', width: 25 },
        { header: 'Price', key: 'price', width: 15 },
        { header: 'Image URL', key: 'image_url', width: 30 },
      ];

      sheet.addRows(data);

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename=products_report.xlsx');

      await workbook.xlsx.write(res);
      res.end();
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Report generation failed' });
  }
});
// Get single product by ID
router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT p.*, c.name AS category_name FROM products p JOIN categories c ON p.category_id = c.id WHERE p.id = $1',
      [req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database query failed' });
  }
});

// Update product
router.put('/:id', async (req, res) => {
  try {
    const { name, price, image_url, category_id } = req.body;
    const result = await pool.query(
      'UPDATE products SET name=$1, price=$2, image_url=$3, category_id=$4, updated_at=now() WHERE id=$5 RETURNING *',
      [name, price, image_url, category_id, req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Update failed' });
  }
});

// Delete product
router.delete('/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM products WHERE id=$1', [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Delete failed' });
  }
});

// Product list with pagination, sorting, and searching
router.get('/', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, parseInt(req.query.limit) || 20);
    const offset = (page - 1) * limit;
    const search = req.query.search || null;
    const category = req.query.category || null;
    const sort = req.query.sort || 'created_desc';

    const params = [];
    let where = 'WHERE TRUE';

    if (search) {
      params.push(`%${search}%`);
      where += ` AND (LOWER(p.name) LIKE LOWER($${params.length}) OR LOWER(c.name) LIKE LOWER($${params.length}))`;
    }

    if (category) {
      params.push(category);
      where += ` AND p.category_id = $${params.length}`;
    }

    let order = 'p.created_at DESC';
    if (sort === 'price_asc') order = 'p.price ASC';
    if (sort === 'price_desc') order = 'p.price DESC';

    const sql = `
      SELECT p.id, p.name, p.price, p.image_url, p.category_id, c.name AS category_name,
      COUNT(*) OVER() AS total_count
      FROM products p
      JOIN categories c ON p.category_id = c.id
      ${where}
      ORDER BY ${order}
      LIMIT ${limit} OFFSET ${offset}
    `;

    const result = await pool.query(sql, params);
    const totalCount = result.rows[0] ? parseInt(result.rows[0].total_count) : 0;

    res.json({
      page,
      limit,
      total: totalCount,
      products: result.rows
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Query failed' });
  }
});




// Upload large CSV file and process asynchronously
router.post('/bulk-upload', upload.single('file'), async (req, res) => {
  const filePath = req.file.path;
  const batchSize = 500; // how many records to insert per batch
  const products = [];

  // ✅ 1. Respond immediately to avoid timeout (client doesn’t wait)
  res.json({
    message: 'File uploaded successfully. Processing in background...',
    file: path.basename(filePath)
  });

  // ✅ 2. Start processing in the background
  processBulkInsert(filePath, batchSize);
});

// 🧠 Background processor function
async function processBulkInsert(filePath, batchSize) {
  const products = [];
  console.log(`🟢 Starting background upload for ${filePath}...`);

  fs.createReadStream(filePath)
    .pipe(csv())
    .on('data', (row) => {
      products.push({
        name: row.name,
        price: parseFloat(row.price) || 0,
        category_id: row.category_id.trim(),
        image_url: row.image_url || null
      });
    })
    .on('end', async () => {
      console.log(`✅ Parsed ${products.length} products, beginning DB insert...`);
      const client = await pool.connect();

      try {
        await client.query('BEGIN');

        for (let i = 0; i < products.length; i += batchSize) {
          const batch = products.slice(i, i + batchSize);

          // Build batch query dynamically
          const values = [];
          const placeholders = batch
            .map((p, idx) => {
              const offset = idx * 4;
              values.push(p.name, p.price, p.image_url, p.category_id);
              return `($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4})`;
            })
            .join(',');

          const sql = `INSERT INTO products (name, price, image_url, category_id) VALUES ${placeholders}`;
          await client.query(sql, values);

          console.log(`🔹 Inserted batch ${i / batchSize + 1} (${batch.length} records)`);
          // Yield event loop to prevent blocking (for huge files)
          await new Promise((resolve) => setImmediate(resolve));
        }

        await client.query('COMMIT');
        console.log('🎉 Bulk insert completed successfully!');
      } catch (err) {
        await client.query('ROLLBACK');
        console.error('❌ Bulk insert failed:', err.message);
      } finally {
        client.release();
        fs.unlink(filePath, () => {}); // cleanup temp file
      }
    });
}


module.exports = router;
