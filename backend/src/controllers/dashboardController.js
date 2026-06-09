const db = require('../config/db');

const getAdminDashboard = async (req, res) => {
  try {
    const [[totalPatients]] = await db.execute(
      'SELECT COUNT(*) AS total FROM patients'
    );

    const [[totalDoctors]] = await db.execute(
      'SELECT COUNT(*) AS total FROM doctors'
    );

    const [[todaySchedules]] = await db.execute(
      `
      SELECT COUNT(*) AS total 
      FROM consultation_schedules 
      WHERE consultation_date = CURDATE()
      `
    );

    const [[attendance]] = await db.execute(
      `
      SELECT 
        COUNT(*) AS total_schedule,
        SUM(CASE WHEN status = 'done' THEN 1 ELSE 0 END) AS attended,
        SUM(CASE WHEN status = 'absent' THEN 1 ELSE 0 END) AS absent,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled
      FROM consultation_schedules
      `
    );

    const totalSchedule = Number(attendance.total_schedule || 0);
    const attended = Number(attendance.attended || 0);

    const attendanceRate =
      totalSchedule > 0
        ? Number(((attended / totalSchedule) * 100).toFixed(2))
        : 0;

    const [doctorOccupancy] = await db.execute(
      `
      SELECT 
        d.id,
        u.name AS doctor_name,
        d.specialization,
        COUNT(s.id) AS total_schedule_today,
        ROUND((COUNT(s.id) / 8) * 100, 2) AS occupancy_percent
      FROM doctors d
      JOIN users u ON d.user_id = u.id
      LEFT JOIN consultation_schedules s 
        ON d.id = s.doctor_id 
        AND s.consultation_date = CURDATE()
        AND s.status != 'cancelled'
      GROUP BY d.id, u.name, d.specialization
      ORDER BY occupancy_percent DESC
      `
    );

    const [dailyQueue] = await db.execute(
      `
      SELECT 
        s.queue_number,
        s.start_time,
        s.end_time,
        s.status,
        patient_user.name AS patient_name,
        doctor_user.name AS doctor_name
      FROM consultation_schedules s
      JOIN patients p ON s.patient_id = p.id
      JOIN users patient_user ON p.user_id = patient_user.id
      JOIN doctors d ON s.doctor_id = d.id
      JOIN users doctor_user ON d.user_id = doctor_user.id
      WHERE s.consultation_date = CURDATE()
      ORDER BY s.queue_number ASC
      `
    );

    return res.json({
      message: 'Dashboard admin berhasil diambil',
      data: {
        total_patients: totalPatients.total,
        total_doctors: totalDoctors.total,
        today_schedules: todaySchedules.total,
        attendance_rate: attendanceRate,
        attendance_summary: attendance,
        doctor_occupancy: doctorOccupancy,
        daily_queue: dailyQueue
      }
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Gagal mengambil dashboard admin',
      error: error.message
    });
  }
};

const getDoctorDashboard = async (req, res) => {
  try {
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

    const [[todayTotal]] = await db.execute(
      `
      SELECT COUNT(*) AS total
      FROM consultation_schedules
      WHERE doctor_id = ? AND consultation_date = CURDATE()
      `,
      [doctorId]
    );

    const [[doneTotal]] = await db.execute(
      `
      SELECT COUNT(*) AS total
      FROM consultation_schedules
      WHERE doctor_id = ? 
      AND consultation_date = CURDATE()
      AND status = 'done'
      `,
      [doctorId]
    );

    const [[waitingTotal]] = await db.execute(
      `
      SELECT COUNT(*) AS total
      FROM consultation_schedules
      WHERE doctor_id = ? 
      AND consultation_date = CURDATE()
      AND status IN ('scheduled', 'waiting')
      `,
      [doctorId]
    );

    const [queue] = await db.execute(
      `
      SELECT 
        s.id,
        s.patient_id,
        s.queue_number,
        s.start_time,
        s.end_time,
        s.status,
        s.notes,
        u.name AS patient_name,
        u.phone
      FROM consultation_schedules s
      JOIN patients p ON s.patient_id = p.id
      JOIN users u ON p.user_id = u.id
      WHERE s.doctor_id = ?
      AND s.consultation_date = CURDATE()
      ORDER BY s.queue_number ASC
      `,
      [doctorId]
    );

    return res.json({
      message: 'Dashboard dokter berhasil diambil',
      data: {
        today_total: todayTotal.total,
        done_total: doneTotal.total,
        waiting_total: waitingTotal.total,
        today_queue: queue
      }
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Gagal mengambil dashboard dokter',
      error: error.message
    });
  }
};

const getPatientDashboard = async (req, res) => {
  try {
    const [patientRows] = await db.execute(
      'SELECT id FROM patients WHERE user_id = ? LIMIT 1',
      [req.user.id]
    );

    if (patientRows.length === 0) {
      return res.status(404).json({
        message: 'Data pasien tidak ditemukan'
      });
    }

    const patientId = patientRows[0].id;

    const [nextSchedule] = await db.execute(
      `
      SELECT 
        s.id,
        s.consultation_date,
        s.start_time,
        s.end_time,
        s.queue_number,
        s.status,
        doctor_user.name AS doctor_name,
        d.specialization,
        d.room
      FROM consultation_schedules s
      JOIN doctors d ON s.doctor_id = d.id
      JOIN users doctor_user ON d.user_id = doctor_user.id
      WHERE s.patient_id = ?
      AND s.consultation_date >= CURDATE()
      AND s.status IN ('scheduled', 'waiting')
      ORDER BY s.consultation_date ASC, s.start_time ASC
      LIMIT 1
      `,
      [patientId]
    );

    const [history] = await db.execute(
  `
  SELECT 
    s.id,
    s.consultation_date,
    s.start_time,
    s.end_time,
    s.queue_number,
    s.status,
    s.notes,
    doctor_user.name AS doctor_name,
    d.specialization,
    CASE 
      WHEN s.status = 'done' THEN (
        SELECT GROUP_CONCAT(mr.note SEPARATOR '<br>')
        FROM medicine_recommendations mr
        WHERE mr.schedule_id = s.id
        AND mr.note IS NOT NULL
        AND mr.note <> ''
      )
      ELSE NULL
    END AS patient_note
  FROM consultation_schedules s
  JOIN doctors d ON s.doctor_id = d.id
  JOIN users doctor_user ON d.user_id = doctor_user.id
  WHERE s.patient_id = ?
  ORDER BY s.consultation_date DESC, s.start_time DESC
  `,
  [patientId]
);

    return res.json({
      message: 'Dashboard pasien berhasil diambil',
      data: {
        next_schedule: nextSchedule[0] || null,
        history
      }
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Gagal mengambil dashboard pasien',
      error: error.message
    });
  }
};

module.exports = {
  getAdminDashboard,
  getDoctorDashboard,
  getPatientDashboard
};
