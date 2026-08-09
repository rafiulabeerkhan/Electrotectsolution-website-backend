const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');

/**
 * Initialize Products table in PostgreSQL
 */
const initProductTable = async () => {
  try {
    const createTableQuery = `
      CREATE TABLE IF NOT EXISTS products (
        id VARCHAR(36) PRIMARY KEY,
        product_description TEXT NOT NULL,
        unit VARCHAR(100) NOT NULL,
        total_price NUMERIC(15, 2) NOT NULL,
        qty NUMERIC(15, 2) NOT NULL,
        unit_price NUMERIC(15, 2) NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `;
    await db.query(createTableQuery);
    console.log('Products table initialized successfully');
  } catch (error) {
    console.error('Error initializing products table:', error);
  }
};

const getAllProducts = async () => {
  const query = `SELECT * FROM products ORDER BY created_at DESC;`;
  const { rows } = await db.query(query);
  return rows;
};

const getProductById = async (id) => {
  const query = `SELECT * FROM products WHERE id = $1;`;
  const { rows } = await db.query(query, [id]);
  return rows[0];
};

const createProduct = async ({ product_description, unit, total_price, qty, unit_price }) => {
  const id = uuidv4();
  const query = `
    INSERT INTO products (id, product_description, unit, total_price, qty, unit_price)
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING *;
  `;
  const { rows } = await db.query(query, [id, product_description, unit, total_price, qty, unit_price]);
  return rows[0];
};

const updateProduct = async (id, { product_description, unit, total_price, qty, unit_price }) => {
  const query = `
    UPDATE products
    SET 
      product_description = COALESCE($2, product_description),
      unit = COALESCE($3, unit),
      total_price = COALESCE($4, total_price),
      qty = COALESCE($5, qty),
      unit_price = COALESCE($6, unit_price)
    WHERE id = $1
    RETURNING *;
  `;
  const { rows } = await db.query(query, [id, product_description, unit, total_price, qty, unit_price]);
  return rows[0];
};

const deleteProduct = async (id) => {
  const query = `DELETE FROM products WHERE id = $1 RETURNING *;`;
  const { rows } = await db.query(query, [id]);
  return rows[0];
};

module.exports = {
  initProductTable,
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
