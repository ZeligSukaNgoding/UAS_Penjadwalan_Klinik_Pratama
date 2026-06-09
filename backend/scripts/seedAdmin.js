const bcrypt = require('bcryptjs');
const db = require('../src/config/db');
require('dotenv').config();

const seedAdmin = async () => {
  try {
    const name = 'Admin Klinik';
    const email = 'admin@klinik.com';
    const password = 'admin123';

    const [existingAdmin] = await db.execute(
      'SELECT id FROM users WHERE email = ? LIMIT 1',
      [email]
    );

    if (existingAdmin.length > 0) {
      console.log('Admin sudah ada');
      process.exit();
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await db.execute(
      `
      INSERT INTO users (name, email, password, role, phone, address)
      VALUES (?, ?, ?, 'admin', ?, ?)
      `,
      [
        name,
        email,
        hashedPassword,
        '08123456789',
        'Klinik Utama'
      ]
    );

    console.log('Admin berhasil dibuat');
    console.log('Email    : admin@klinik.com');
    console.log('Password : admin123');

    process.exit();
  } catch (error) {
    console.error('Gagal membuat admin:', error.message);
    process.exit(1);
  }
};

seedAdmin();
