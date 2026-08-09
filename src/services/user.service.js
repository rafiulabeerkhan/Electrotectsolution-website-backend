const db = require('../config/database');
const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');

/**
 * Initialize Users table in PostgreSQL and Seed Default Admin User if empty
 */
const initUserTable = async () => {
  try {
    const createTableQuery = `
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(36) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(50) NOT NULL DEFAULT 'USER',
        designation VARCHAR(255),
        phone_number VARCHAR(255),
        signature_photo VARCHAR(255),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `;
    await db.query(createTableQuery);

    // Alter table to add columns if they don't exist
    try {
      await db.query(`ALTER TABLE users ADD COLUMN phone_number VARCHAR(255);`);
    } catch (e) {}
    
    try {
      await db.query(`ALTER TABLE users ADD COLUMN signature_photo VARCHAR(255);`);
    } catch (e) {}

    try {
      await db.query(`ALTER TABLE users ADD COLUMN designation VARCHAR(255);`);
    } catch (e) {}

    // Check if any admin exists
    const checkUserQuery = `SELECT * FROM users WHERE role = 'ADMIN' LIMIT 1;`;
    const { rows } = await db.query(checkUserQuery);

    if (rows.length === 0) {
      const defaultAdminEmail = process.env.ADMIN_EMAIL || 'admin@admin.com';
      const defaultAdminPassword = process.env.ADMIN_PASSWORD || 'adminpassword123';
      const hashedPassword = await bcrypt.hash(defaultAdminPassword, 10);
      const adminId = uuidv4();

      const insertAdminQuery = `
        INSERT INTO users (id, name, email, password, role)
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (email) DO NOTHING;
      `;
      await db.query(insertAdminQuery, [
        adminId,
        'Initial Admin',
        defaultAdminEmail,
        hashedPassword,
        'ADMIN',
      ]);

      console.log('----------------------------------------------------');
      console.log('Initial Admin User Created Successfully:');
      console.log(`Email: ${defaultAdminEmail}`);
      console.log(`Password: ${defaultAdminPassword}`);
      console.log('----------------------------------------------------');
    }
  } catch (error) {
    console.error('Error initializing users table:', error);
  }
};

const findUserByEmail = async (email) => {
  const query = `SELECT * FROM users WHERE email = $1;`;
  const { rows } = await db.query(query, [email]);
  return rows[0];
};

const findUserById = async (id) => {
  const query = `SELECT id, name, email, role, designation, phone_number, signature_photo, created_at FROM users WHERE id = $1;`;
  const { rows } = await db.query(query, [id]);
  return rows[0];
};

const createUser = async ({ name, email, password, role = 'USER', designation, phone_number, signature_photo }) => {
  const hashedPassword = await bcrypt.hash(password, 10);
  const id = uuidv4();
  const query = `
    INSERT INTO users (id, name, email, password, role, designation, phone_number, signature_photo)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    RETURNING id, name, email, role, designation, phone_number, signature_photo, created_at;
  `;
  const { rows } = await db.query(query, [id, name, email, hashedPassword, role, designation, phone_number, signature_photo]);
  return rows[0];
};

const updateUser = async (id, { name, role, designation, phone_number, signature_photo, password }) => {
  let query;
  let params;

  if (password) {
    const hashedPassword = await bcrypt.hash(password, 10);
    if (signature_photo) {
      query = `UPDATE users SET name = $1, role = $2, designation = $3, phone_number = $4, signature_photo = $5, password = $6 WHERE id = $7 RETURNING id, name, email, role, designation, phone_number, signature_photo, created_at;`;
      params = [name, role, designation, phone_number, signature_photo, hashedPassword, id];
    } else {
      query = `UPDATE users SET name = $1, role = $2, designation = $3, phone_number = $4, password = $5 WHERE id = $6 RETURNING id, name, email, role, designation, phone_number, signature_photo, created_at;`;
      params = [name, role, designation, phone_number, hashedPassword, id];
    }
  } else {
    if (signature_photo) {
      query = `UPDATE users SET name = $1, role = $2, designation = $3, phone_number = $4, signature_photo = $5 WHERE id = $6 RETURNING id, name, email, role, designation, phone_number, signature_photo, created_at;`;
      params = [name, role, designation, phone_number, signature_photo, id];
    } else {
      query = `UPDATE users SET name = $1, role = $2, designation = $3, phone_number = $4 WHERE id = $5 RETURNING id, name, email, role, designation, phone_number, signature_photo, created_at;`;
      params = [name, role, designation, phone_number, id];
    }
  }

  const { rows } = await db.query(query, params);
  return rows[0];
};

module.exports = {
  initUserTable,
  findUserByEmail,
  findUserById,
  createUser,
  updateUser,
};
