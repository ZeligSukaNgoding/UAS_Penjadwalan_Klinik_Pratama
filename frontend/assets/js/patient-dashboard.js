requireAuth(["patient"]);

async function loadPatientDashboard() {
  try {
    const result = await apiRequest("/dashboard/patient");
    const data = result.data;

    renderNextSchedule(data.next_schedule);
    renderHistory(data.history || []);
  } catch (error) {
    alert(error.message);
  }
}

function renderNextSchedule(schedule) {
  const box = document.getElementById("nextScheduleBox");

  if (!schedule) {
    box.innerHTML = `<div class="empty-state">Belum ada jadwal konsultasi aktif.</div>`;
    return;
  }

  box.innerHTML = `
    <div>
      <span>No. Antrean</span>
      <div class="big-number">${schedule.queue_number}</div>
    </div>
    <p><strong>Tanggal:</strong> ${formatDate(schedule.consultation_date)}</p>
    <p><strong>Jam:</strong> ${formatTime(schedule.start_time)} - ${formatTime(schedule.end_time)}</p>
    <p><strong>Dokter:</strong> ${schedule.doctor_name}</p>
    <p><strong>Spesialisasi:</strong> ${schedule.specialization || "-"}</p>
    <p><strong>Ruangan:</strong> ${schedule.room || "-"}</p>
    <p><strong>Status:</strong> ${statusBadge(schedule.status)}</p>
  `;
}

function renderHistory(items) {
  const tbody = document.getElementById("historyBody");

  if (!items.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="empty-state">Belum ada riwayat konsultasi.</td></tr>`;
    return;
  }

  tbody.innerHTML = items
    .map((item) => `
      <tr>
        <td>${formatDate(item.consultation_date)}</td>
        <td>${item.doctor_name}</td>
        <td>${item.specialization || "-"}</td>
        <td>${item.queue_number}</td>
        <td>${formatTime(item.start_time)} - ${formatTime(item.end_time)}</td>
        <td>${statusBadge(item.status)}</td>
        <td>${item.status === "done" ? item.patient_note || "-" : "-"}</td>
      </tr>
    `)
    .join("");
}

loadPatientDashboard();
