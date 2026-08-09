require('dotenv').config();
const db = require('./src/config/database');

async function checkAdmins() {
  try {
    const { rows } = await db.query("SELECT id, email, role, name FROM users WHERE role = 'ADMIN'");
    console.log("Found admins:", rows);
    
    const allUsers = await db.query("SELECT id, email, role, name FROM users");
    console.log("All users:", allUsers.rows);
    
    process.exit(0);
  } catch (err) {
    console.error("Error:", err.message);
    process.exit(1);
  }
}

checkAdmins();
