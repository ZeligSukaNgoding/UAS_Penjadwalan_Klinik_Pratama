const db = require('../config/db');

const getAllMedicines = async (req, res) => {
  try {
    const whereClause = req.user.role === 'doctor' ? 'WHERE is_active = true' : '';

    const [medicines] = await db.execute(
      `
      SELECT 
        id,
        name,
        default_dosage,
        default_usage_rule,
        notes,
        is_active,
        created_at,
        updated_at
      FROM medicines
      ${whereClause}
      ORDER BY name ASC
      `
    );

    return res.json({
      message: 'Data obat berhasil diambil',
      data: medicines
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Gagal mengambil data obat',
      error: error.message
    });
  }
};

const getMedicineById = async (req, res) => {
  try {
    const { id } = req.params;

    const [medicines] = await db.execute(
      `
      SELECT 
        id,
        name,
        default_dosage,
        default_usage_rule,
        notes,
        is_active,
        created_at,
        updated_at
      FROM medicines
      WHERE id = ?
      LIMIT 1
      `,
      [id]
    );

    if (medicines.length === 0) {
      return res.status(404).json({
        message: 'Obat tidak ditemukan'
      });
    }

    return res.json({
      message: 'Detail obat berhasil diambil',
      data: medicines[0]
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Gagal mengambil detail obat',
      error: error.message
    });
  }
};

const createMedicine = async (req, res) => {
  try {
    const {
      name,
      default_dosage,
      default_usage_rule,
      notes
    } = req.body;

    const normalizedName = String(name || '').trim();

    if (!normalizedName) {
      return res.status(400).json({
        message: 'Nama obat wajib diisi'
      });
    }

    const [existing] = await db.execute(
      'SELECT id FROM medicines WHERE LOWER(name) = LOWER(?) LIMIT 1',
      [normalizedName]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        message: 'Nama obat sudah terdaftar'
      });
    }

    await db.execute(
      `
      INSERT INTO medicines (name, default_dosage, default_usage_rule, notes, is_active)
      VALUES (?, ?, ?, ?, true)
      `,
      [
        normalizedName,
        default_dosage ? String(default_dosage).trim() : null,
        default_usage_rule ? String(default_usage_rule).trim() : null,
        notes ? String(notes).trim() : null
      ]
    );

    return res.status(201).json({
      message: 'Obat berhasil ditambahkan'
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        message: 'Nama obat sudah terdaftar'
      });
    }

    return res.status(500).json({
      message: 'Gagal menambahkan obat',
      error: error.message
    });
  }
};

const updateMedicine = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      default_dosage,
      default_usage_rule,
      notes,
      is_active
    } = req.body;

    const normalizedName = String(name || '').trim();

    if (!normalizedName) {
      return res.status(400).json({
        message: 'Nama obat wajib diisi'
      });
    }

    const [medicines] = await db.execute(
      'SELECT id FROM medicines WHERE id = ? LIMIT 1',
      [id]
    );

    if (medicines.length === 0) {
      return res.status(404).json({
        message: 'Obat tidak ditemukan'
      });
    }

    const [duplicates] = await db.execute(
      'SELECT id FROM medicines WHERE LOWER(name) = LOWER(?) AND id <> ? LIMIT 1',
      [normalizedName, id]
    );

    if (duplicates.length > 0) {
      return res.status(409).json({
        message: 'Nama obat sudah digunakan oleh data obat lain'
      });
    }

    await db.execute(
      `
      UPDATE medicines
      SET name = ?, default_dosage = ?, default_usage_rule = ?, notes = ?, is_active = ?
      WHERE id = ?
      `,
      [
        normalizedName,
        default_dosage ? String(default_dosage).trim() : null,
        default_usage_rule ? String(default_usage_rule).trim() : null,
        notes ? String(notes).trim() : null,
        is_active === undefined ? true : Boolean(is_active),
        id
      ]
    );

    return res.json({
      message: 'Data obat berhasil diperbarui'
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        message: 'Nama obat sudah digunakan oleh data obat lain'
      });
    }

    return res.status(500).json({
      message: 'Gagal memperbarui obat',
      error: error.message
    });
  }
};

const deleteMedicine = async (req, res) => {
  try {
    const { id } = req.params;

    const [medicines] = await db.execute(
      'SELECT id FROM medicines WHERE id = ? LIMIT 1',
      [id]
    );

    if (medicines.length === 0) {
      return res.status(404).json({
        message: 'Obat tidak ditemukan'
      });
    }

    await db.execute(
      'UPDATE medicines SET is_active = false WHERE id = ?',
      [id]
    );

    return res.json({
      message: 'Obat berhasil dinonaktifkan'
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Gagal menonaktifkan obat',
      error: error.message
    });
  }
};

const getAllMedicineRecommendations = async (req, res) => {
  try {
    const params = [];
    let whereClause = '';

    if (req.user.role === 'doctor') {
      whereClause = 'WHERE doctor_user.id = ?';
      params.push(req.user.id);
    }

    if (req.query.schedule_id) {
      whereClause += whereClause ? ' AND r.schedule_id = ?' : 'WHERE r.schedule_id = ?';
      params.push(req.query.schedule_id);
    }

    if (req.query.patient_id) {
      whereClause += whereClause ? ' AND r.patient_id = ?' : 'WHERE r.patient_id = ?';
      params.push(req.query.patient_id);
    }

    const [recommendations] = await db.execute(
      `
      SELECT
        r.id,
        r.schedule_id,
        r.patient_id,
        r.doctor_id,
        r.medicine_id,
        r.medicine_name,
        r.dosage,
        r.usage_rule,
        r.duration,
        r.note,
        r.created_at,
        s.consultation_date,
        s.queue_number,
        s.start_time,
        s.end_time,
        patient_user.name AS patient_name,
        patient_user.phone AS patient_phone,
        p.medical_record_number,
        doctor_user.name AS doctor_name
      FROM medicine_recommendations r
      JOIN consultation_schedules s ON r.schedule_id = s.id
      JOIN patients p ON r.patient_id = p.id
      JOIN users patient_user ON p.user_id = patient_user.id
      JOIN doctors d ON r.doctor_id = d.id
      JOIN users doctor_user ON d.user_id = doctor_user.id
      ${whereClause}
      ORDER BY r.created_at DESC, r.id DESC
      `,
      params
    );

    return res.json({
      message: 'Data rekomendasi obat berhasil diambil',
      data: recommendations
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Gagal mengambil rekomendasi obat',
      error: error.message
    });
  }
};

const createMedicineRecommendation = async (req, res) => {
  try {
    const {
      schedule_id,
      medicine_id,
      medicine_name,
      dosage,
      usage_rule,
      duration,
      note
    } = req.body;

    if (!schedule_id || (!medicine_id && !medicine_name) || !dosage || !usage_rule) {
      return res.status(400).json({
        message: 'Jadwal pasien, obat, dosis, dan aturan pakai wajib diisi'
      });
    }

    const [doctorRows] = await db.execute(
      'SELECT id FROM doctors WHERE user_id = ? LIMIT 1',
      [req.user.id]
    );

    if (doctorRows.length === 0) {
      return res.status(404).json({
        message: 'Data dokter tidak ditemukan'
      });
    }

    const doctorId = doctorRows[0].id;

    const [schedules] = await db.execute(
      `
      SELECT id, patient_id, doctor_id, status
      FROM consultation_schedules
      WHERE id = ?
      LIMIT 1
      `,
      [schedule_id]
    );

    if (schedules.length === 0) {
      return res.status(404).json({
        message: 'Jadwal konsultasi tidak ditemukan'
      });
    }

    const schedule = schedules[0];

    if (schedule.doctor_id !== doctorId) {
      return res.status(403).json({
        message: 'Dokter hanya bisa menambahkan obat untuk jadwal miliknya sendiri'
      });
    }

    if (['absent', 'cancelled'].includes(schedule.status)) {
      return res.status(400).json({
        message: 'Rekomendasi obat tidak dapat ditambahkan untuk jadwal tidak hadir atau dibatalkan'
      });
    }

    let selectedMedicineId = medicine_id || null;
    let selectedMedicineName = medicine_name ? String(medicine_name).trim() : '';

    if (selectedMedicineId) {
      const [medicines] = await db.execute(
        'SELECT id, name FROM medicines WHERE id = ? AND is_active = true LIMIT 1',
        [selectedMedicineId]
      );

      if (medicines.length === 0) {
        return res.status(404).json({
          message: 'Obat tidak ditemukan atau tidak aktif'
        });
      }

      selectedMedicineName = medicines[0].name;
    }

    if (!selectedMedicineName) {
      return res.status(400).json({
        message: 'Nama obat wajib diisi'
      });
    }

    await db.execute(
      `
      INSERT INTO medicine_recommendations
      (schedule_id, patient_id, doctor_id, medicine_id, medicine_name, dosage, usage_rule, duration, note)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        schedule.id,
        schedule.patient_id,
        doctorId,
        selectedMedicineId,
        selectedMedicineName,
        String(dosage).trim(),
        String(usage_rule).trim(),
        duration ? String(duration).trim() : null,
        note ? String(note).trim() : null
      ]
    );

    return res.status(201).json({
      message: 'Rekomendasi obat berhasil ditambahkan'
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Gagal menambahkan rekomendasi obat',
      error: error.message
    });
  }
};

module.exports = {
  getAllMedicines,
  getMedicineById,
  createMedicine,
  updateMedicine,
  deleteMedicine,
  getAllMedicineRecommendations,
  createMedicineRecommendation
};
