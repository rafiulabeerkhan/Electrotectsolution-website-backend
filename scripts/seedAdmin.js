require('dotenv').config();
const db = require('../src/config/database');
const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');

const seedAdmin = async () => {
  try {
    const email = process.env.ADMIN_EMAIL || 'admin@admin.com';
    const rawPassword = process.env.ADMIN_PASSWORD || 'adminpassword123';

    // Delete existing if any
    await db.query('DELETE FROM users WHERE email = $1', [email]);

    const hashedPassword = await bcrypt.hash(rawPassword, 10);
    const adminId = uuidv4();

    await db.query(
      'INSERT INTO users (id, name, email, password, role) VALUES ($1, $2, $3, $4, $5)',
      [adminId, 'System Admin', email, hashedPassword, 'ADMIN']
    );

    const { rows } = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    const match = await bcrypt.compare(rawPassword, rows[0].password);

    console.log('====================================================');
    console.log('✅ INITIAL ADMIN CREATED SUCCESSFULLY IN NEON DB');
    console.log('====================================================');
    console.log(`Email:    ${email}`);
    console.log(`Password: ${rawPassword}`);
    console.log(`Bcrypt Test Result: ${match ? 'MATCH (Valid)' : 'FAILED'}`);
    console.log('====================================================');
  } catch (error) {
    console.error('Error seeding admin user:', error);
  } finally {
    db.pool.end();
  }
};

seedAdmin();
