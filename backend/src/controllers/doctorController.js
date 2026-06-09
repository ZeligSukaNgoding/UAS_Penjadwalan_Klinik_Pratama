const bcrypt = require('bcryptjs');
const db = require('../config/db');

const getAllDoctors = async (req, res) => {
  try {
    const [doctors] = await db.execute(`
      SELECT 
        d.id,
        d.specialization,
        d.room,
        d.is_active,
        u.name,
        u.email,
        u.phone,
        u.address,
        d.created_at
      FROM doctors d
      JOIN users u ON d.user_id = u.id
      ORDER BY d.id DESC
    `);

    return res.json({
      message: 'Data dokter berhasil diambil',
      data: doctors
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Terjadi kesalahan server',
      error: error.message
    });
  }
};

const getDoctorById = async (req, res) => {
  try {
    const { id } = req.params;

    const [doctors] = await db.execute(
      `
      SELECT 
        d.id,
        d.specialization,
        d.room,
        d.is_active,
        u.name,
        u.email,
        u.phone,
        u.address,
        d.created_at
      FROM doctors d
      JOIN users u ON d.user_id = u.id
      WHERE d.id = ?
      LIMIT 1
      `,
      [id]
    );

    if (doctors.length === 0) {
      return res.status(404).json({
        message: 'Dokter tidak ditemukan'
      });
    }

    return res.json({
      message: 'Detail dokter berhasil diambil',
      data: doctors[0]
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Terjadi kesalahan server',
      error: error.message
    });
  }
};

const createDoctor = async (req, res) => {
  const connection = await db.getConnection();

  try {
    const {
      name,
      email,
      password,
      phone,
      address,
      specialization,
      room
    } = req.body;

    if (!name || !email || !password || !specialization) {
      return res.status(400).json({
        message: 'Nama, email, password, dan spesialisasi wajib diisi'
      });
    }

    await connection.beginTransaction();

    const hashedPassword = await bcrypt.hash(password, 10);

    const [userResult] = await connection.execute(
      `
      INSERT INTO users (name, email, password, role, phone, address)
      VALUES (?, ?, ?, 'doctor', ?, ?)
      `,
      [name, email.toLowerCase().trim(), hashedPassword, phone || null, address || null]
    );

    const userId = userResult.insertId;

    await connection.execute(
      `
      INSERT INTO doctors (user_id, specialization, room, is_active)
      VALUES (?, ?, ?, true)
      `,
      [userId, specialization, room || null]
    );

    await connection.commit();

    return res.status(201).json({
      message: 'Dokter berhasil ditambahkan'
    });
  } catch (error) {
    await connection.rollback();

    return res.status(500).json({
      message: 'Gagal menambahkan dokter',
      error: error.message
    });
  } finally {
    connection.release();
  }
};

const updateDoctor = async (req, res) => {
  const connection = await db.getConnection();

  try {
    const { id } = req.params;

    const {
      name,
      email,
      phone,
      address,
      specialization,
      room,
      is_active
    } = req.body;

    if (!name || !email || !specialization) {
      return res.status(400).json({
        message: 'Nama, email, dan spesialisasi wajib diisi'
      });
    }

    const [doctors] = await connection.execute(
      'SELECT user_id FROM doctors WHERE id = ? LIMIT 1',
      [id]
    );

    if (doctors.length === 0) {
      return res.status(404).json({
        message: 'Dokter tidak ditemukan'
      });
    }

    const userId = doctors[0].user_id;

    await connection.beginTransaction();

    await connection.execute(
      `
      UPDATE users
      SET name = ?, email = ?, phone = ?, address = ?
      WHERE id = ?
      `,
      [name, email.toLowerCase().trim(), phone || null, address || null, userId]
    );

    await connection.execute(
      `
      UPDATE doctors
      SET specialization = ?, room = ?, is_active = ?
      WHERE id = ?
      `,
      [specialization, room || null, Number(is_active) === 1 ? 1 : 0, id]
    );

    await connection.commit();

    return res.json({
      message: 'Data dokter berhasil diperbarui'
    });
  } catch (error) {
    await connection.rollback();

    return res.status(500).json({
      message: 'Gagal memperbarui dokter',
      error: error.message
    });
  } finally {
    connection.release();
  }
};

const deleteDoctor = async (req, res) => {
  try {
    const { id } = req.params;

    const [doctors] = await db.execute(
      'SELECT user_id FROM doctors WHERE id = ? LIMIT 1',
      [id]
    );

    if (doctors.length === 0) {
      return res.status(404).json({
        message: 'Dokter tidak ditemukan'
      });
    }

    const userId = doctors[0].user_id;

    await db.execute('DELETE FROM users WHERE id = ?', [userId]);

    return res.json({
      message: 'Dokter berhasil dihapus'
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Gagal menghapus dokter',
      error: error.message
    });
  }
};

module.exports = {
  getAllDoctors,
  getDoctorById,
  createDoctor,
  updateDoctor,
  deleteDoctor
};
