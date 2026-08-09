require('dotenv').config();
const db = require('./src/config/database');
const bcrypt = require('bcrypt');

async function resetAdminPassword() {
  try {
    const defaultAdminEmail = 'admin@admin.com';
    const newPassword = 'adminpassword123';
    
    // Hash the new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    
    // Update the database
    const query = `UPDATE users SET password = $1 WHERE email = $2 RETURNING email`;
    const { rows } = await db.query(query, [hashedPassword, defaultAdminEmail]);
    
    if (rows.length > 0) {
      console.log(`Successfully reset password for ${rows[0].email} to: ${newPassword}`);
    } else {
      console.log('User not found.');
    }
    process.exit(0);
  } catch (err) {
    console.error("Error:", err.message);
    process.exit(1);
  }
}

resetAdminPassword();
