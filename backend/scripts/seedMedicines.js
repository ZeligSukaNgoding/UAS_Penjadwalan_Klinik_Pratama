const db = require('../src/config/db');

const medicines = [
  ['Paracetamol', '500 mg', '3x sehari setelah makan', 'Obat penurun demam dan pereda nyeri'],
  ['Amoxicillin', '500 mg', '3x sehari sesuai anjuran dokter', 'Antibiotik; gunakan sesuai instruksi dokter'],
  ['Cetirizine', '10 mg', '1x sehari', 'Obat alergi'],
  ['Ibuprofen', '400 mg', '2-3x sehari setelah makan', 'Pereda nyeri; hindari bila ada kontraindikasi lambung/ginjal'],
  ['Omeprazole', '20 mg', '1x sehari sebelum makan', 'Obat asam lambung']
];

async function run() {
  try {
    for (const [name, defaultDosage, defaultUsageRule, notes] of medicines) {
      await db.execute(
        `
        INSERT INTO medicines (name, default_dosage, default_usage_rule, notes, is_active)
        VALUES (?, ?, ?, ?, true)
        ON DUPLICATE KEY UPDATE
          default_dosage = VALUES(default_dosage),
          default_usage_rule = VALUES(default_usage_rule),
          notes = VALUES(notes),
          is_active = true
        `,
        [name, defaultDosage, defaultUsageRule, notes]
      );
    }

    console.log('Seed data obat berhasil dijalankan.');
  } finally {
    await db.end();
  }
}

run().catch((error) => {
  console.error('Seed data obat gagal:');
  console.error(error.message);
  process.exit(1);
});
