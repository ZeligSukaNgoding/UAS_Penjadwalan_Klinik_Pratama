requireAuth(["doctor"]);

let todayQueue = [];
let medicines = [];
let recommendations = [];

const finalStatuses = ["done", "absent", "cancelled"];

async function loadDoctorDashboard() {
  try {
    const result = await apiRequest("/dashboard/doctor");
    const data = result.data;

    document.getElementById("todayTotal").textContent = data.today_total || 0;
    document.getElementById("waitingTotal").textContent = data.waiting_total || 0;
    document.getElementById("doneTotal").textContent = data.done_total || 0;

    todayQueue = data.today_queue || [];
    renderQueue(todayQueue);
    renderScheduleOptions();
  } catch (error) {
    alert(error.message);
  }
}

async function loadMedicines() {
  try {
    const result = await apiRequest("/medicines");
    medicines = result.data || [];
    renderMedicineOptions();
  } catch (error) {
    showPageMessage(error.message, "error");
  }
}

async function loadRecommendations() {
  try {
    const result = await apiRequest("/medicine-recommendations");
    recommendations = result.data || [];
    renderRecommendations();
  } catch (error) {
    showPageMessage(error.message, "error");
  }
}

function renderQueue(items) {
  const tbody = document.getElementById("doctorQueueBody");

  if (!items.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="empty-state">Belum ada antrean hari ini.</td></tr>`;
    return;
  }

  tbody.innerHTML = items
    .map((item) => {
      const isDisabled = finalStatuses.includes(item.status);
      const disabledAttribute = isDisabled ? "disabled" : "";

      return `
        <tr class="${isDisabled ? "disabled-row" : ""}">
          <td>${item.queue_number}</td>
          <td>${item.patient_name}</td>
          <td>${item.phone || "-"}</td>
          <td>${formatTime(item.start_time)} - ${formatTime(item.end_time)}</td>
          <td>${statusBadge(item.status)}</td>
          <td>
            <div class="action-row">
              <button class="btn btn-secondary btn-small" onclick="updateStatus(${item.id}, 'waiting')" ${disabledAttribute}>Menunggu</button>
              <button class="btn btn-primary btn-small" onclick="updateStatus(${item.id}, 'done')" ${disabledAttribute}>Selesai</button>
              <button class="btn btn-danger btn-small" onclick="updateStatus(${item.id}, 'absent')" ${disabledAttribute}>Tidak Hadir</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
}

function renderScheduleOptions() {
  const select = document.getElementById("medicineScheduleId");
  if (!select) return;

  const selectableQueue = todayQueue.filter((item) => !["absent", "cancelled"].includes(item.status));

  select.innerHTML = `<option value="">Pilih pasien dari antrean hari ini</option>` + selectableQueue
    .map((item) => `
      <option value="${item.id}">
        No. ${item.queue_number} - ${item.patient_name} (${formatTime(item.start_time)} - ${formatTime(item.end_time)})
      </option>
    `)
    .join("");
}

function renderMedicineOptions() {
  const select = document.getElementById("medicineId");
  if (!select) return;

  select.innerHTML = `<option value="">Pilih obat</option>` + medicines
    .map((item) => `
      <option value="${item.id}">
        ${item.name}
      </option>
    `)
    .join("");
}

function renderRecommendations() {
  const tbody = document.getElementById("doctorMedicineBody");
  if (!tbody) return;

  if (!recommendations.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="empty-state">Belum ada rekomendasi obat.</td></tr>`;
    return;
  }

  tbody.innerHTML = recommendations
    .map((item) => `
      <tr>
        <td>${formatDate(item.created_at)}</td>
        <td>${item.queue_number}</td>
        <td>${item.patient_name}</td>
        <td>${item.medicine_name}</td>
        <td>${item.dosage}</td>
        <td>${item.usage_rule}</td>
        <td>${item.duration || "-"}</td>
      </tr>
    `)
    .join("");
}

function fillSelectedScheduleInfo() {
  const scheduleId = document.getElementById("medicineScheduleId").value;
  const selectedSchedule = todayQueue.find((item) => String(item.id) === String(scheduleId));

  document.getElementById("medicineQueueNumber").value = selectedSchedule?.queue_number || "";
  document.getElementById("medicinePatientName").value = selectedSchedule?.patient_name || "";
}

function fillSelectedMedicineInfo() {
  const medicineId = document.getElementById("medicineId").value;
  const selectedMedicine = medicines.find((item) => String(item.id) === String(medicineId));

  document.getElementById("dosage").value = selectedMedicine?.default_dosage || "";
  document.getElementById("usageRule").value = selectedMedicine?.default_usage_rule || "";
}

async function updateStatus(id, status) {
  try {
    await apiRequest(`/schedules/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status })
    });

    await loadDoctorDashboard();
  } catch (error) {
    alert(error.message);
  }
}

const medicineForm = document.getElementById("medicineForm");

if (medicineForm) {
  document.getElementById("medicineScheduleId").addEventListener("change", fillSelectedScheduleInfo);
  document.getElementById("medicineId").addEventListener("change", fillSelectedMedicineInfo);

  medicineForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const payload = {
      schedule_id: document.getElementById("medicineScheduleId").value,
      medicine_id: document.getElementById("medicineId").value,
      dosage: document.getElementById("dosage").value.trim(),
      usage_rule: document.getElementById("usageRule").value.trim(),
      duration: document.getElementById("duration").value.trim(),
      note: document.getElementById("medicineNote").value.trim()
    };

    try {
      await apiRequest("/medicine-recommendations", {
        method: "POST",
        body: JSON.stringify(payload)
      });

      showPageMessage("Rekomendasi obat berhasil ditambahkan", "success");
      medicineForm.reset();
      document.getElementById("medicineQueueNumber").value = "";
      document.getElementById("medicinePatientName").value = "";
      await loadRecommendations();
    } catch (error) {
      showPageMessage(error.message, "error");
    }
  });
}

setUserInfo();
loadDoctorDashboard();
loadMedicines();
loadRecommendations();
