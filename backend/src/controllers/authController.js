const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: 'Email dan password wajib diisi'
      });
    }

    const [users] = await db.execute(
      'SELECT * FROM users WHERE email = ? LIMIT 1',
      [email.toLowerCase().trim()]
    );

    if (users.length === 0) {
      return res.status(404).json({
        message: 'Email tidak ditemukan'
      });
    }

    const user = users[0];
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        message: 'Password salah'
      });
    }

    const token = jwt.sign(
      {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.JWT_EXPIRES_IN || '1d'
      }
    );

    return res.json({
      message: 'Login berhasil',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        address: user.address
      }
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Terjadi kesalahan server',
      error: error.message
    });
  }
};


const patientLogin = async (req, res) => {
  try {
    const { medical_record_number, birth_date } = req.body;

    if (!medical_record_number || !birth_date) {
      return res.status(400).json({
        message: 'Nomor rekam medis dan tanggal lahir wajib diisi'
      });
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(birth_date)) {
      return res.status(400).json({
        message: 'Format tanggal lahir tidak valid. Gunakan format YYYY-MM-DD'
      });
    }

    const [patients] = await db.execute(
      `
      SELECT 
        u.id,
        u.name,
        u.email,
        u.role,
        u.phone,
        u.address,
        p.id AS patient_id,
        p.medical_record_number,
        p.birth_date
      FROM patients p
      JOIN users u ON p.user_id = u.id
      WHERE p.medical_record_number = ?
      AND p.birth_date = ?
      LIMIT 1
      `,
      [medical_record_number.trim(), birth_date.trim()]
    );

    if (patients.length === 0) {
      return res.status(404).json({
        message: 'Nomor rekam medis atau tanggal lahir tidak sesuai'
      });
    }

    const patient = patients[0];

    const token = jwt.sign(
      {
        id: patient.id,
        name: patient.name,
        email: patient.email,
        role: patient.role,
        patient_id: patient.patient_id,
        medical_record_number: patient.medical_record_number
      },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.JWT_EXPIRES_IN || '1d'
      }
    );

    return res.json({
      message: 'Login pasien berhasil',
      token,
      user: {
        id: patient.id,
        patient_id: patient.patient_id,
        name: patient.name,
        email: patient.email,
        role: patient.role,
        phone: patient.phone,
        address: patient.address,
        medical_record_number: patient.medical_record_number
      }
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Terjadi kesalahan server',
      error: error.message
    });
  }
};

const profile = async (req, res) => {
  try {
    const [users] = await db.execute(
      'SELECT id, name, email, role, phone, address, created_at FROM users WHERE id = ? LIMIT 1',
      [req.user.id]
    );

    if (users.length === 0) {
      return res.status(404).json({
        message: 'User tidak ditemukan'
      });
    }

    return res.json({
      message: 'Profile berhasil diambil',
      user: users[0]
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Terjadi kesalahan server',
      error: error.message
    });
  }
};

module.exports = {
  login,
  patientLogin,
  profile
};
