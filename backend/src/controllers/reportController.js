const db = require('../config/db');

const REPORT_SLOT_CAPACITY = 8;

const isValidDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(String(value || ''));

const normalizeReportDate = (value) => {
  if (isValidDate(value)) return value;

  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const date = String(today.getDate()).padStart(2, '0');

  return `${year}-${month}-${date}`;
};

const formatDateTimeForFile = () => {
  const now = new Date();
  return now.toISOString().replace(/[:.]/g, '-').slice(0, 19);
};

const csvSafeValue = (value) => {
  if (value === null || value === undefined) return '';

  const rawValue = String(value);
  const safeFormulaValue = /^[=+\-@]/.test(rawValue) ? `'${rawValue}` : rawValue;
  return `"${safeFormulaValue.replace(/"/g, '""')}"`;
};

const buildCsvSection = (title, headers, rows) => {
  const lines = [title, headers.map(csvSafeValue).join(',')];

  if (rows.length === 0) {
    lines.push(csvSafeValue('Tidak ada data'));
  } else {
    rows.forEach((row) => {
      lines.push(row.map(csvSafeValue).join(','));
    });
  }

  return lines.join('\n');
};

const buildDailyReportData = async (reportDate) => {
  const [[totalPatients]] = await db.execute('SELECT COUNT(*) AS total FROM patients');

  const [[dailySummary]] = await db.execute(
    `
    SELECT
      COUNT(*) AS total_schedule,
      COUNT(DISTINCT patient_id) AS total_unique_patients,
      SUM(CASE WHEN status = 'scheduled' THEN 1 ELSE 0 END) AS scheduled,
      SUM(CASE WHEN status = 'waiting' THEN 1 ELSE 0 END) AS waiting,
      SUM(CASE WHEN status = 'done' THEN 1 ELSE 0 END) AS done,
      SUM(CASE WHEN status = 'absent' THEN 1 ELSE 0 END) AS absent,
      SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled
    FROM consultation_schedules
    WHERE consultation_date = ?
    `,
    [reportDate]
  );

  const [patients] = await db.execute(
    `
    SELECT
      s.queue_number,
      p.medical_record_number,
      patient_user.name AS patient_name,
      p.gender,
      doctor_user.name AS doctor_name,
      d.specialization,
      d.room,
      s.start_time,
      s.end_time,
      s.status,
      s.notes
    FROM consultation_schedules s
    JOIN patients p ON s.patient_id = p.id
    JOIN users patient_user ON p.user_id = patient_user.id
    JOIN doctors d ON s.doctor_id = d.id
    JOIN users doctor_user ON d.user_id = doctor_user.id
    WHERE s.consultation_date = ?
    ORDER BY s.queue_number ASC, s.start_time ASC
    `,
    [reportDate]
  );

  const [doctorOccupancy] = await db.execute(
    `
    SELECT
      d.id,
      doctor_user.name AS doctor_name,
      d.specialization,
      d.room,
      COUNT(s.id) AS total_schedule,
      SUM(CASE WHEN s.status IN ('scheduled', 'waiting') THEN 1 ELSE 0 END) AS active_queue,
      SUM(CASE WHEN s.status = 'done' THEN 1 ELSE 0 END) AS done,
      SUM(CASE WHEN s.status = 'absent' THEN 1 ELSE 0 END) AS absent,
      SUM(CASE WHEN s.status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled,
      ROUND((SUM(CASE WHEN s.id IS NOT NULL AND s.status <> 'cancelled' THEN 1 ELSE 0 END) / ?) * 100, 2) AS occupancy_percent
    FROM doctors d
    JOIN users doctor_user ON d.user_id = doctor_user.id
    LEFT JOIN consultation_schedules s
      ON d.id = s.doctor_id
      AND s.consultation_date = ?
    GROUP BY d.id, doctor_user.name, d.specialization, d.room
    ORDER BY occupancy_percent DESC, total_schedule DESC, doctor_user.name ASC
    `,
    [REPORT_SLOT_CAPACITY, reportDate]
  );

  return {
    report_date: reportDate,
    slot_capacity_per_doctor: REPORT_SLOT_CAPACITY,
    generated_at: new Date().toISOString(),
    summary: {
      total_registered_patients: Number(totalPatients.total || 0),
      total_daily_schedules: Number(dailySummary.total_schedule || 0),
      total_daily_patients: Number(dailySummary.total_unique_patients || 0),
      scheduled: Number(dailySummary.scheduled || 0),
      waiting: Number(dailySummary.waiting || 0),
      done: Number(dailySummary.done || 0),
      absent: Number(dailySummary.absent || 0),
      cancelled: Number(dailySummary.cancelled || 0)
    },
    patients,
    doctor_occupancy: doctorOccupancy.map((item) => ({
      ...item,
      total_schedule: Number(item.total_schedule || 0),
      active_queue: Number(item.active_queue || 0),
      done: Number(item.done || 0),
      absent: Number(item.absent || 0),
      cancelled: Number(item.cancelled || 0),
      occupancy_percent: Number(item.occupancy_percent || 0)
    }))
  };
};

const buildDailyReportCsv = (report) => {
  const summaryRows = [
    ['Tanggal laporan', report.report_date],
    ['Total pasien terdaftar', report.summary.total_registered_patients],
    ['Pasien terjadwal hari ini', report.summary.total_daily_patients],
    ['Total jadwal hari ini', report.summary.total_daily_schedules],
    ['Terjadwal', report.summary.scheduled],
    ['Menunggu', report.summary.waiting],
    ['Selesai', report.summary.done],
    ['Tidak hadir', report.summary.absent],
    ['Dibatalkan', report.summary.cancelled],
    ['Kapasitas slot per dokter', report.slot_capacity_per_doctor],
    ['Dibuat pada', report.generated_at]
  ];

  const patientRows = report.patients.map((item) => [
    item.queue_number,
    item.medical_record_number,
    item.patient_name,
    item.gender === 'male' ? 'Laki-laki' : item.gender === 'female' ? 'Perempuan' : item.gender || '-',
    item.doctor_name,
    item.specialization || '-',
    item.room || '-',
    item.start_time,
    item.end_time,
    item.status,
    item.notes || '-'
  ]);

  const occupancyRows = report.doctor_occupancy.map((item) => [
    item.doctor_name,
    item.specialization || '-',
    item.room || '-',
    item.total_schedule,
    item.active_queue,
    item.done,
    item.absent,
    item.cancelled,
    `${item.occupancy_percent}%`
  ]);

  return [
    buildCsvSection(
      'Ringkasan Laporan Harian',
      ['Keterangan', 'Nilai'],
      summaryRows
    ),
    buildCsvSection(
      'Data Pasien Harian',
      ['No Antrean', 'No Rekam Medis', 'Nama Pasien', 'Gender', 'Dokter', 'Spesialisasi', 'Ruangan', 'Jam Mulai', 'Jam Selesai', 'Status', 'Catatan'],
      patientRows
    ),
    buildCsvSection(
      'Okupansi Dokter',
      ['Dokter', 'Spesialisasi', 'Ruangan', 'Total Jadwal', 'Antrean Aktif', 'Selesai', 'Tidak Hadir', 'Dibatalkan', 'Okupansi'],
      occupancyRows
    )
  ].join('\n\n');
};

const getDailyReport = async (req, res) => {
  try {
    const { date, format } = req.query;
    const reportDate = normalizeReportDate(date);

    if (date && !isValidDate(date)) {
      return res.status(400).json({
        message: 'Format tanggal tidak valid. Gunakan format YYYY-MM-DD'
      });
    }

    const report = await buildDailyReportData(reportDate);

    if (String(format || '').toLowerCase() === 'csv') {
      const csv = buildDailyReportCsv(report);
      const filename = `laporan-harian-klinik-${reportDate}-${formatDateTimeForFile()}.csv`;

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      return res.send(`\uFEFF${csv}`);
    }

    return res.json({
      message: 'Laporan harian berhasil diambil',
      data: report
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Gagal mengambil laporan harian',
      error: error.message
    });
  }
};

module.exports = {
  getDailyReport
};
