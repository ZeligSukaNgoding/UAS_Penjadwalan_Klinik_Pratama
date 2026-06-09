requireAuth(["admin"]);

let occupancyChart = null;
let attendanceChart = null;
let currentDailyReport = null;

const reportDateInput = document.getElementById("reportDate");
const previewReportBtn = document.getElementById("previewReportBtn");
const exportReportBtn = document.getElementById("exportReportBtn");
const printReportBtn = document.getElementById("printReportBtn");

function getTodayInputValue() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const date = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${date}`;
}

function escapeHTML(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function setReportMessage(message, type = "success") {
  const messageElement = document.getElementById("reportMessage");
  if (!messageElement) return;

  messageElement.textContent = message;
  messageElement.className = `message left ${type}`;
}

async function loadAdminDashboard() {
  try {
    const result = await apiRequest("/dashboard/admin");
    const data = result.data;

    document.getElementById("totalPatients").textContent = data.total_patients || 0;
    document.getElementById("totalDoctors").textContent = data.total_doctors || 0;
    document.getElementById("todaySchedules").textContent = data.today_schedules || 0;
    document.getElementById("attendanceRate").textContent = `${data.attendance_rate || 0}%`;

    renderOccupancyChart(data.doctor_occupancy || []);
    renderAttendanceChart(data.attendance_summary || {});
    renderDailyQueue(data.daily_queue || []);
  } catch (error) {
    alert(error.message);
  }
}

async function loadDailyReport() {
  try {
    const date = reportDateInput.value || getTodayInputValue();
    const result = await apiRequest(`/reports/daily?date=${encodeURIComponent(date)}`);
    currentDailyReport = result.data;
    renderDailyReport(currentDailyReport);
    setReportMessage(`Laporan tanggal ${formatDate(date)} berhasil ditampilkan.`, "success");
  } catch (error) {
    setReportMessage(error.message, "error");
  }
}

function renderDailyReport(report) {
  const summary = report.summary || {};

  document.getElementById("reportDailyPatients").textContent = summary.total_daily_patients || 0;
  document.getElementById("reportDailySchedules").textContent = summary.total_daily_schedules || 0;
  document.getElementById("reportDone").textContent = summary.done || 0;
  document.getElementById("reportCancelled").textContent = summary.cancelled || 0;

  renderReportPatients(report.patients || []);
  renderReportOccupancy(report.doctor_occupancy || []);
}

function renderReportPatients(items) {
  const tbody = document.getElementById("reportPatientsBody");

  if (!items.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="empty-state">Belum ada pasien terjadwal pada tanggal ini.</td></tr>`;
    return;
  }

  tbody.innerHTML = items
    .map((item) => `
      <tr>
        <td>${escapeHTML(item.queue_number)}</td>
        <td>
          <strong>${escapeHTML(item.patient_name)}</strong><br>
          <span class="table-muted">${escapeHTML(item.medical_record_number)}</span>
        </td>
        <td>${escapeHTML(item.doctor_name)}</td>
        <td>${formatTime(item.start_time)} - ${formatTime(item.end_time)}</td>
        <td>${statusBadge(item.status)}</td>
      </tr>
    `)
    .join("");
}

function renderReportOccupancy(items) {
  const tbody = document.getElementById("reportOccupancyBody");

  if (!items.length) {
    tbody.innerHTML = `<tr><td colspan="4" class="empty-state">Belum ada data dokter.</td></tr>`;
    return;
  }

  tbody.innerHTML = items
    .map((item) => `
      <tr>
        <td>
          <strong>${escapeHTML(item.doctor_name)}</strong><br>
          <span class="table-muted">${escapeHTML(item.specialization || "-")}</span>
        </td>
        <td>${escapeHTML(item.total_schedule || 0)}</td>
        <td>${escapeHTML(item.done || 0)}</td>
        <td>${escapeHTML(item.occupancy_percent || 0)}%</td>
      </tr>
    `)
    .join("");
}

async function exportDailyReport() {
  try {
    const date = reportDateInput.value || getTodayInputValue();
    const token = getToken();
    const response = await fetch(`${API_BASE_URL}/reports/daily?date=${encodeURIComponent(date)}&format=csv`, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    if (!response.ok) {
      let result = { message: "Export laporan gagal" };
      try {
        result = await response.json();
      } catch (error) {
        // Abaikan jika response bukan JSON.
      }
      throw new Error(result.message || "Export laporan gagal");
    }

    const blob = await response.blob();
    const disposition = response.headers.get("Content-Disposition") || "";
    const filenameMatch = disposition.match(/filename="?([^";]+)"?/i);
    const filename = filenameMatch ? filenameMatch[1] : `laporan-harian-klinik-${date}.csv`;

    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(downloadUrl);

    setReportMessage("File laporan berhasil diexport.", "success");
  } catch (error) {
    setReportMessage(error.message, "error");
  }
}

function genderLabel(gender) {
  if (gender === "male") return "Laki-laki";
  if (gender === "female") return "Perempuan";
  return gender || "-";
}

function getStatusText(status) {
  const temp = document.createElement("div");
  temp.innerHTML = statusBadge(status);
  return temp.textContent || statusLabel(status);
}

function buildPrintableReport(report) {
  const summary = report.summary || {};
  const patientRows = (report.patients || [])
    .map((item) => `
      <tr>
        <td>${escapeHTML(item.queue_number)}</td>
        <td>${escapeHTML(item.medical_record_number)}</td>
        <td>${escapeHTML(item.patient_name)}</td>
        <td>${escapeHTML(genderLabel(item.gender))}</td>
        <td>${escapeHTML(item.doctor_name)}</td>
        <td>${escapeHTML(item.specialization || "-")}</td>
        <td>${formatTime(item.start_time)} - ${formatTime(item.end_time)}</td>
        <td>${escapeHTML(getStatusText(item.status))}</td>
      </tr>
    `)
    .join("") || `<tr><td colspan="8">Tidak ada data pasien pada tanggal ini.</td></tr>`;

  const occupancyRows = (report.doctor_occupancy || [])
    .map((item) => `
      <tr>
        <td>${escapeHTML(item.doctor_name)}</td>
        <td>${escapeHTML(item.specialization || "-")}</td>
        <td>${escapeHTML(item.room || "-")}</td>
        <td>${escapeHTML(item.total_schedule || 0)}</td>
        <td>${escapeHTML(item.active_queue || 0)}</td>
        <td>${escapeHTML(item.done || 0)}</td>
        <td>${escapeHTML(item.absent || 0)}</td>
        <td>${escapeHTML(item.cancelled || 0)}</td>
        <td>${escapeHTML(item.occupancy_percent || 0)}%</td>
      </tr>
    `)
    .join("") || `<tr><td colspan="9">Tidak ada data dokter.</td></tr>`;

  return `
    <!DOCTYPE html>
    <html lang="id">
    <head>
      <meta charset="UTF-8" />
      <title>Laporan Harian Klinik ${escapeHTML(report.report_date)}</title>
      <style>
        body { font-family: Arial, sans-serif; color: #111827; margin: 32px; }
        h1 { margin-bottom: 4px; }
        h2 { margin-top: 28px; }
        p { margin-top: 0; color: #4b5563; }
        .summary { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 20px 0; }
        .summary div { border: 1px solid #d1d5db; border-radius: 8px; padding: 12px; }
        .summary span { display: block; color: #6b7280; font-size: 12px; }
        .summary strong { font-size: 22px; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 12px; }
        th, td { border: 1px solid #d1d5db; padding: 8px; text-align: left; }
        th { background: #f3f4f6; }
        @media print { body { margin: 18px; } .no-print { display: none; } }
      </style>
    </head>
    <body>
      <button class="no-print" onclick="window.print()">Cetak / Simpan PDF</button>
      <h1>Laporan Harian Klinik</h1>
      <p>Tanggal laporan: ${formatDate(report.report_date)} | Kapasitas: ${escapeHTML(report.slot_capacity_per_doctor)} slot/dokter/hari</p>
      <div class="summary">
        <div><span>Total pasien terdaftar</span><strong>${escapeHTML(summary.total_registered_patients || 0)}</strong></div>
        <div><span>Pasien terjadwal</span><strong>${escapeHTML(summary.total_daily_patients || 0)}</strong></div>
        <div><span>Total jadwal</span><strong>${escapeHTML(summary.total_daily_schedules || 0)}</strong></div>
        <div><span>Selesai</span><strong>${escapeHTML(summary.done || 0)}</strong></div>
      </div>

      <h2>Data Pasien Harian</h2>
      <table>
        <thead>
          <tr>
            <th>No.</th>
            <th>No. RM</th>
            <th>Pasien</th>
            <th>Gender</th>
            <th>Dokter</th>
            <th>Spesialisasi</th>
            <th>Jam</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>${patientRows}</tbody>
      </table>

      <h2>Okupansi Dokter</h2>
      <table>
        <thead>
          <tr>
            <th>Dokter</th>
            <th>Spesialisasi</th>
            <th>Ruangan</th>
            <th>Total Jadwal</th>
            <th>Antrean Aktif</th>
            <th>Selesai</th>
            <th>Tidak Hadir</th>
            <th>Dibatalkan</th>
            <th>Okupansi</th>
          </tr>
        </thead>
        <tbody>${occupancyRows}</tbody>
      </table>
    </body>
    </html>
  `;
}

async function printDailyReport() {
  try {
    if (!currentDailyReport || currentDailyReport.report_date !== reportDateInput.value) {
      await loadDailyReport();
    }

    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      throw new Error("Popup browser diblokir. Izinkan popup untuk mencetak laporan.");
    }

    printWindow.document.open();
    printWindow.document.write(buildPrintableReport(currentDailyReport));
    printWindow.document.close();
    printWindow.focus();
  } catch (error) {
    setReportMessage(error.message, "error");
  }
}
  
function renderOccupancyChart(items) {
  const ctx = document.getElementById("occupancyChart");
  const labels = items.map((item) => item.doctor_name);
  const values = items.map((item) => Number(item.occupancy_percent || 0));

  if (occupancyChart) occupancyChart.destroy();

  occupancyChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels,
      datasets: [
        {
          label: "Okupansi (%)",
          data: values
        }
      ]
    },
    options: {
      responsive: true,
      scales: {
        y: {
          beginAtZero: true,
          max: 100
        }
      }
    }
  });
}

function renderAttendanceChart(summary) {
  const ctx = document.getElementById("attendanceChart");

  const values = [
    Number(summary.attended || 0),
    Number(summary.absent || 0),
    Number(summary.cancelled || 0)
  ];

  if (attendanceChart) attendanceChart.destroy();

  attendanceChart = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: ["Selesai", "Tidak Hadir", "Dibatalkan"],
      datasets: [
        {
          data: values
        }
      ]
    },
    options: {
      responsive: true
    }
  });
}

function renderDailyQueue(items) {
  const tbody = document.getElementById("dailyQueueBody");

  if (!items.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="empty-state">Belum ada antrean hari ini.</td></tr>`;
    return;
  }

  tbody.innerHTML = items
    .map((item) => `
      <tr>
        <td>${escapeHTML(item.queue_number)}</td>
        <td>${escapeHTML(item.patient_name)}</td>
        <td>${escapeHTML(item.doctor_name)}</td>
        <td>${formatTime(item.start_time)} - ${formatTime(item.end_time)}</td>
        <td>${statusBadge(item.status)}</td>
      </tr>
    `)
    .join("");
}

reportDateInput.value = getTodayInputValue();
previewReportBtn.addEventListener("click", loadDailyReport);
exportReportBtn.addEventListener("click", exportDailyReport);
printReportBtn.addEventListener("click", printDailyReport);

loadAdminDashboard();
loadDailyReport();
