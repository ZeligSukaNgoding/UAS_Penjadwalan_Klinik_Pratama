const db = require('../src/config/db');

async function ensureUniqueMedicalRecordNumber(connection) {
  const [duplicates] = await connection.execute(`
    SELECT medical_record_number, COUNT(*) AS total
    FROM patients
    GROUP BY medical_record_number
    HAVING total > 1
  `);

  if (duplicates.length > 0) {
    const duplicateNumbers = duplicates
      .map((item) => `${item.medical_record_number} (${item.total} data)`)
      .join(', ');

    throw new Error(
      `Tidak bisa membuat UNIQUE nomor rekam medis karena masih ada data duplikat: ${duplicateNumbers}`
    );
  }

  const [indexes] = await connection.execute(`
    SELECT INDEX_NAME
    FROM INFORMATION_SCHEMA.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'patients'
      AND INDEX_NAME = 'uk_patients_medical_record_number'
    LIMIT 1
  `);

  if (indexes.length === 0) {
    await connection.execute(`
      ALTER TABLE patients
      ADD CONSTRAINT uk_patients_medical_record_number UNIQUE (medical_record_number)
    `);
  }
}

async function createMedicineTables(connection) {
  await connection.execute(`
    CREATE TABLE IF NOT EXISTS medicines (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      default_dosage VARCHAR(100) NULL,
      default_usage_rule VARCHAR(255) NULL,
      notes TEXT NULL,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT uk_medicines_name UNIQUE (name)
    )
  `);

  await connection.execute(`
    CREATE TABLE IF NOT EXISTS medicine_recommendations (
      id INT AUTO_INCREMENT PRIMARY KEY,
      schedule_id INT NOT NULL,
      patient_id INT NOT NULL,
      doctor_id INT NOT NULL,
      medicine_id INT NULL,
      medicine_name VARCHAR(100) NOT NULL,
      dosage VARCHAR(100) NOT NULL,
      usage_rule VARCHAR(255) NOT NULL,
      duration VARCHAR(100) NULL,
      note TEXT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_med_rec_schedule FOREIGN KEY (schedule_id) REFERENCES consultation_schedules(id) ON DELETE CASCADE,
      CONSTRAINT fk_med_rec_patient FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
      CONSTRAINT fk_med_rec_doctor FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE,
      CONSTRAINT fk_med_rec_medicine FOREIGN KEY (medicine_id) REFERENCES medicines(id) ON DELETE SET NULL
    )
  `);
}

async function run() {
  const connection = await db.getConnection();

  try {
    await ensureUniqueMedicalRecordNumber(connection);
    await createMedicineTables(connection);
    console.log('Migrasi database berhasil dijalankan.');
  } finally {
    connection.release();
    await db.end();
  }
}

run().catch((error) => {
  console.error('Migrasi database gagal:');
  console.error(error.message);
  process.exit(1);
});
