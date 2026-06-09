const bcrypt = require('bcryptjs');
const db = require('../config/db');

const normalizeMedicalRecordNumber = (value) => String(value || '').trim();

const isDuplicateMedicalRecordError = (error) =>
  error.code === 'ER_DUP_ENTRY' && String(error.message || '').includes('medical_record');


const getAllPatients = async (req, res) => {
  try {
    const [patients] = await db.execute(`
      SELECT 
        p.id,
        p.medical_record_number,
        p.birth_date,
        p.gender,
        u.name,
        u.email,
        u.phone,
        u.address,
        p.created_at
      FROM patients p
      JOIN users u ON p.user_id = u.id
      ORDER BY p.id DESC
    `);

    return res.json({
      message: 'Data pasien berhasil diambil',
      data: patients
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Terjadi kesalahan server',
      error: error.message
    });
  }
};

const getPatientById = async (req, res) => {
  try {
    const { id } = req.params;

    const [patients] = await db.execute(
      `
      SELECT 
        p.id,
        p.medical_record_number,
        p.birth_date,
        p.gender,
        u.name,
        u.email,
        u.phone,
        u.address,
        p.created_at
      FROM patients p
      JOIN users u ON p.user_id = u.id
      WHERE p.id = ?
      LIMIT 1
      `,
      [id]
    );

    if (patients.length === 0) {
      return res.status(404).json({
        message: 'Pasien tidak ditemukan'
      });
    }

    return res.json({
      message: 'Detail pasien berhasil diambil',
      data: patients[0]
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Terjadi kesalahan server',
      error: error.message
    });
  }
};

const createPatient = async (req, res) => {
  const connection = await db.getConnection();

  try {
    const {
      name,
      email,
      phone,
      address,
      medical_record_number,
      birth_date,
      gender
    } = req.body;

    const normalizedMedicalRecordNumber = normalizeMedicalRecordNumber(medical_record_number);

    if (!name || !email || !normalizedMedicalRecordNumber || !birth_date || !gender) {
      return res.status(400).json({
        message: 'Nama, email, nomor rekam medis, tanggal lahir, dan gender wajib diisi'
      });
    }

    const [duplicates] = await connection.execute(
      'SELECT id FROM patients WHERE medical_record_number = ? LIMIT 1',
      [normalizedMedicalRecordNumber]
    );

    if (duplicates.length > 0) {
      return res.status(409).json({
        message: 'Nomor rekam medis sudah digunakan oleh pasien lain'
      });
    }

    await connection.beginTransaction();

    // Pasien login melalui nomor rekam medis + tanggal lahir.
    // Password tetap diisi secara internal karena kolom users.password wajib ada.
    const generatedPassword = `${normalizedMedicalRecordNumber}-${birth_date}`;
    const hashedPassword = await bcrypt.hash(generatedPassword, 10);

    const [userResult] = await connection.execute(
      `
      INSERT INTO users (name, email, password, role, phone, address)
      VALUES (?, ?, ?, 'patient', ?, ?)
      `,
      [name, email.toLowerCase().trim(), hashedPassword, phone || null, address || null]
    );

    const userId = userResult.insertId;

    await connection.execute(
      `
      INSERT INTO patients (user_id, medical_record_number, birth_date, gender)
      VALUES (?, ?, ?, ?)
      `,
      [userId, normalizedMedicalRecordNumber, birth_date, gender]
    );

    await connection.commit();

    return res.status(201).json({
      message: 'Pasien berhasil ditambahkan'
    });
  } catch (error) {
    await connection.rollback();

    if (isDuplicateMedicalRecordError(error)) {
      return res.status(409).json({
        message: 'Nomor rekam medis sudah digunakan oleh pasien lain'
      });
    }

    return res.status(500).json({
      message: 'Gagal menambahkan pasien',
      error: error.message
    });
  } finally {
    connection.release();
  }
};

const updatePatient = async (req, res) => {
  const connection = await db.getConnection();

  try {
    const { id } = req.params;

    const {
      name,
      email,
      phone,
      address,
      medical_record_number,
      birth_date,
      gender
    } = req.body;

    const normalizedMedicalRecordNumber = normalizeMedicalRecordNumber(medical_record_number);

    if (!name || !email || !normalizedMedicalRecordNumber || !birth_date || !gender) {
      return res.status(400).json({
        message: 'Nama, email, nomor rekam medis, tanggal lahir, dan gender wajib diisi'
      });
    }

    const [patients] = await connection.execute(
      'SELECT user_id FROM patients WHERE id = ? LIMIT 1',
      [id]
    );

    if (patients.length === 0) {
      return res.status(404).json({
        message: 'Pasien tidak ditemukan'
      });
    }

    const [duplicates] = await connection.execute(
      'SELECT id FROM patients WHERE medical_record_number = ? AND id <> ? LIMIT 1',
      [normalizedMedicalRecordNumber, id]
    );

    if (duplicates.length > 0) {
      return res.status(409).json({
        message: 'Nomor rekam medis sudah digunakan oleh pasien lain'
      });
    }

    const userId = patients[0].user_id;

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
      UPDATE patients
      SET medical_record_number = ?, birth_date = ?, gender = ?
      WHERE id = ?
      `,
      [normalizedMedicalRecordNumber, birth_date, gender, id]
    );

    await connection.commit();

    return res.json({
      message: 'Data pasien berhasil diperbarui'
    });
  } catch (error) {
    await connection.rollback();

    if (isDuplicateMedicalRecordError(error)) {
      return res.status(409).json({
        message: 'Nomor rekam medis sudah digunakan oleh pasien lain'
      });
    }

    return res.status(500).json({
      message: 'Gagal memperbarui pasien',
      error: error.message
    });
  } finally {
    connection.release();
  }
};

const deletePatient = async (req, res) => {
  try {
    const { id } = req.params;

    const [patients] = await db.execute(
      'SELECT user_id FROM patients WHERE id = ? LIMIT 1',
      [id]
    );

    if (patients.length === 0) {
      return res.status(404).json({
        message: 'Pasien tidak ditemukan'
      });
    }

    const userId = patients[0].user_id;

    await db.execute('DELETE FROM users WHERE id = ?', [userId]);

    return res.json({
      message: 'Pasien berhasil dihapus'
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Gagal menghapus pasien',
      error: error.message
    });
  }
};

module.exports = {
  getAllPatients,
  getPatientById,
  createPatient,
  updatePatient,
  deletePatient
};
