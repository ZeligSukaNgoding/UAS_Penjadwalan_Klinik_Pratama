const db = require('../config/db');

const getAllSchedules = async (req, res) => {
  try {
    let query = `
      SELECT 
        s.id,
        s.consultation_date,
        s.start_time,
        s.end_time,
        s.queue_number,
        s.status,
        s.notes,
        patient_user.name AS patient_name,
        doctor_user.name AS doctor_name,
        d.specialization,
        d.room
      FROM consultation_schedules s
      JOIN patients p ON s.patient_id = p.id
      JOIN users patient_user ON p.user_id = patient_user.id
      JOIN doctors d ON s.doctor_id = d.id
      JOIN users doctor_user ON d.user_id = doctor_user.id
    `;

    const params = [];

    if (req.user.role === 'doctor') {
      query += ` WHERE d.user_id = ?`;
      params.push(req.user.id);
    }

    if (req.user.role === 'patient') {
      query += ` WHERE p.user_id = ?`;
      params.push(req.user.id);
    }

    query += ` ORDER BY s.consultation_date DESC, s.queue_number ASC`;

    const [schedules] = await db.execute(query, params);

    return res.json({
      message: 'Data jadwal berhasil diambil',
      data: schedules
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Terjadi kesalahan server',
      error: error.message
    });
  }
};

const getScheduleById = async (req, res) => {
  try {
    const { id } = req.params;

    const [schedules] = await db.execute(
      `
      SELECT 
        s.id,
        s.patient_id,
        s.doctor_id,
        s.consultation_date,
        s.start_time,
        s.end_time,
        s.queue_number,
        s.status,
        s.notes,
        patient_user.name AS patient_name,
        doctor_user.name AS doctor_name,
        d.specialization,
        d.room,
        p.user_id AS patient_user_id,
        d.user_id AS doctor_user_id
      FROM consultation_schedules s
      JOIN patients p ON s.patient_id = p.id
      JOIN users patient_user ON p.user_id = patient_user.id
      JOIN doctors d ON s.doctor_id = d.id
      JOIN users doctor_user ON d.user_id = doctor_user.id
      WHERE s.id = ?
      LIMIT 1
      `,
      [id]
    );

    if (schedules.length === 0) {
      return res.status(404).json({
        message: 'Jadwal tidak ditemukan'
      });
    }

    const schedule = schedules[0];

    if (req.user.role === 'doctor' && schedule.doctor_user_id !== req.user.id) {
      return res.status(403).json({
        message: 'Akses jadwal dokter lain ditolak'
      });
    }

    if (req.user.role === 'patient' && schedule.patient_user_id !== req.user.id) {
      return res.status(403).json({
        message: 'Akses jadwal pasien lain ditolak'
      });
    }

    delete schedule.patient_user_id;
    delete schedule.doctor_user_id;

    return res.json({
      message: 'Detail jadwal berhasil diambil',
      data: schedule
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Terjadi kesalahan server',
      error: error.message
    });
  }
};

const createSchedule = async (req, res) => {
  try {
    const {
      patient_id,
      doctor_id,
      consultation_date,
      start_time,
      end_time,
      notes
    } = req.body;

    if (!patient_id || !doctor_id || !consultation_date || !start_time || !end_time) {
      return res.status(400).json({
        message: 'Pasien, dokter, tanggal, jam mulai, dan jam selesai wajib diisi'
      });
    }

    const [patientRows] = await db.execute(
      'SELECT id FROM patients WHERE id = ? LIMIT 1',
      [patient_id]
    );

    if (patientRows.length === 0) {
      return res.status(404).json({
        message: 'Pasien tidak ditemukan'
      });
    }

    const [doctorRows] = await db.execute(
      'SELECT id, is_active FROM doctors WHERE id = ? LIMIT 1',
      [doctor_id]
    );

    if (doctorRows.length === 0) {
      return res.status(404).json({
        message: 'Dokter tidak ditemukan'
      });
    }

    if (!doctorRows[0].is_active) {
      return res.status(400).json({
        message: 'Dokter tidak aktif'
      });
    }

    const [queueResult] = await db.execute(
      `
      SELECT COALESCE(MAX(queue_number), 0) + 1 AS next_queue
      FROM consultation_schedules
      WHERE consultation_date = ?
      `,
      [consultation_date]
    );

    const queueNumber = queueResult[0].next_queue;

    await db.execute(
      `
      INSERT INTO consultation_schedules 
      (patient_id, doctor_id, consultation_date, start_time, end_time, queue_number, status, notes)
      VALUES (?, ?, ?, ?, ?, ?, 'scheduled', ?)
      `,
      [
        patient_id,
        doctor_id,
        consultation_date,
        start_time,
        end_time,
        queueNumber,
        notes || null
      ]
    );

    return res.status(201).json({
      message: 'Jadwal konsultasi berhasil dibuat',
      queue_number: queueNumber
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Gagal membuat jadwal konsultasi',
      error: error.message
    });
  }
};

const updateSchedule = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      patient_id,
      doctor_id,
      consultation_date,
      start_time,
      end_time,
      status,
      notes
    } = req.body;

    const allowedStatus = ['scheduled', 'waiting', 'done', 'absent', 'cancelled'];

    if (!patient_id || !doctor_id || !consultation_date || !start_time || !end_time || !status) {
      return res.status(400).json({
        message: 'Pasien, dokter, tanggal, jam mulai, jam selesai, dan status wajib diisi'
      });
    }

    if (!allowedStatus.includes(status)) {
      return res.status(400).json({
        message: 'Status tidak valid'
      });
    }

    const [schedules] = await db.execute(
      'SELECT id FROM consultation_schedules WHERE id = ? LIMIT 1',
      [id]
    );

    if (schedules.length === 0) {
      return res.status(404).json({
        message: 'Jadwal tidak ditemukan'
      });
    }

    await db.execute(
      `
      UPDATE consultation_schedules
      SET 
        patient_id = ?,
        doctor_id = ?,
        consultation_date = ?,
        start_time = ?,
        end_time = ?,
        status = ?,
        notes = ?
      WHERE id = ?
      `,
      [
        patient_id,
        doctor_id,
        consultation_date,
        start_time,
        end_time,
        status,
        notes || null,
        id
      ]
    );

    return res.json({
      message: 'Jadwal berhasil diperbarui'
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Gagal memperbarui jadwal',
      error: error.message
    });
  }
};

const updateScheduleStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const allowedStatus = ['scheduled', 'waiting', 'done', 'absent', 'cancelled'];

    if (!allowedStatus.includes(status)) {
      return res.status(400).json({
        message: 'Status tidak valid'
      });
    }

    const [schedules] = await db.execute(
      `
      SELECT s.id, d.user_id AS doctor_user_id
      FROM consultation_schedules s
      JOIN doctors d ON s.doctor_id = d.id
      WHERE s.id = ?
      LIMIT 1
      `,
      [id]
    );

    if (schedules.length === 0) {
      return res.status(404).json({
        message: 'Jadwal tidak ditemukan'
      });
    }

    if (req.user.role === 'doctor' && schedules[0].doctor_user_id !== req.user.id) {
      return res.status(403).json({
        message: 'Dokter hanya bisa mengubah jadwal miliknya sendiri'
      });
    }

    await db.execute(
      `
      UPDATE consultation_schedules
      SET status = ?
      WHERE id = ?
      `,
      [status, id]
    );

    return res.json({
      message: 'Status jadwal berhasil diperbarui'
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Gagal memperbarui status jadwal',
      error: error.message
    });
  }
};

const deleteSchedule = async (req, res) => {
  try {
    const { id } = req.params;

    const [schedules] = await db.execute(
      'SELECT id FROM consultation_schedules WHERE id = ? LIMIT 1',
      [id]
    );

    if (schedules.length === 0) {
      return res.status(404).json({
        message: 'Jadwal tidak ditemukan'
      });
    }

    await db.execute(
      'DELETE FROM consultation_schedules WHERE id = ?',
      [id]
    );

    return res.json({
      message: 'Jadwal berhasil dihapus'
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Gagal menghapus jadwal',
      error: error.message
    });
  }
};

module.exports = {
  getAllSchedules,
  getScheduleById,
  createSchedule,
  updateSchedule,
  updateScheduleStatus,
  deleteSchedule
};
