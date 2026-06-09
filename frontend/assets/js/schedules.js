requireAuth(["admin"]);

const scheduleForm = document.getElementById("scheduleForm");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const reloadBtn = document.getElementById("reloadBtn");

let schedules = [];
let patients = [];
let doctors = [];

async function loadInitialData() {
  try {
    const [patientsResult, doctorsResult] = await Promise.all([
      apiRequest("/patients"),
      apiRequest("/doctors")
    ]);

    patients = patientsResult.data || [];
    doctors = doctorsResult.data || [];

    renderPatientOptions();
    renderDoctorOptions();
    await loadSchedules();
  } catch (error) {
    alert(error.message);
  }
}

function renderPatientOptions() {
  const select = document.getElementById("patientId");
  select.innerHTML = `<option value="">Pilih pasien</option>` + patients
    .map((patient) => `<option value="${patient.id}">${patient.medical_record_number} - ${patient.name}</option>`)
    .join("");
}

function renderDoctorOptions() {
  const select = document.getElementById("doctorId");

  const activeDoctors = doctors.filter((doctor) => Number(doctor.is_active) === 1); 

  select.innerHTML = `<option value="">Pilih dokter</option>` + activeDoctors
    .map((doctor) => `
      <option value="${doctor.id}">
        ${doctor.name} - ${doctor.specialization || "Dokter"}
      </option>
    `)
    .join("");
}

async function loadSchedules() {
  try {
    const result = await apiRequest("/schedules");
    schedules = result.data || [];
    renderSchedules();
  } catch (error) {
    alert(error.message);
  }
}

function renderSchedules() {
  const tbody = document.getElementById("schedulesBody");

  if (!schedules.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="empty-state">Belum ada jadwal konsultasi.</td></tr>`;
    return;
  }

  tbody.innerHTML = schedules
    .map((item) => `
      <tr>
        <td>${formatDate(item.consultation_date)}</td>
        <td>${item.queue_number}</td>
        <td>${item.patient_name}</td>
        <td>${item.doctor_name}</td>
        <td>${formatTime(item.start_time)} - ${formatTime(item.end_time)}</td>
        <td>${statusBadge(item.status)}</td>
        <td>
          <div class="action-row">
            <button class="btn btn-secondary btn-small" onclick="fillEditForm(${item.id})">Edit</button>
            <button class="btn btn-danger btn-small" onclick="deleteSchedule(${item.id})">Hapus</button>
          </div>
        </td>
      </tr>
    `)
    .join("");
}

async function fillEditForm(id) {
  try {
    const result = await apiRequest(`/schedules/${id}`);
    const schedule = result.data;

    document.getElementById("formTitle").textContent = "Edit Jadwal";
    document.getElementById("scheduleId").value = schedule.id;
    document.getElementById("patientId").value = schedule.patient_id;
    document.getElementById("doctorId").value = schedule.doctor_id;
    document.getElementById("consultationDate").value = formatDateInput(schedule.consultation_date);
    document.getElementById("startTime").value = formatTime(schedule.start_time);
    document.getElementById("endTime").value = formatTime(schedule.end_time);
    document.getElementById("status").value = schedule.status;
    document.getElementById("notes").value = schedule.notes || "";
    document.querySelector(".edit-only").style.display = "grid";

    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (error) {
    showPageMessage(error.message, "error");
  }
}

function resetForm() {
  scheduleForm.reset();
  document.getElementById("scheduleId").value = "";
  document.getElementById("formTitle").textContent = "Tambah Jadwal";
  document.querySelector(".edit-only").style.display = "none";
}

scheduleForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const id = document.getElementById("scheduleId").value;

  const payload = {
    patient_id: document.getElementById("patientId").value,
    doctor_id: document.getElementById("doctorId").value,
    consultation_date: document.getElementById("consultationDate").value,
    start_time: document.getElementById("startTime").value,
    end_time: document.getElementById("endTime").value,
    notes: document.getElementById("notes").value.trim()
  };

  if (id) {
    payload.status = document.getElementById("status").value;
  }

  try {
    if (id) {
      await apiRequest(`/schedules/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload)
      });
      showPageMessage("Jadwal berhasil diperbarui", "success");
    } else {
      const result = await apiRequest("/schedules", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      showPageMessage(`Jadwal berhasil dibuat. Nomor antrean: ${result.queue_number}`, "success");
    }

    resetForm();
    await loadSchedules();
  } catch (error) {
    showPageMessage(error.message, "error");
  }
});

async function deleteSchedule(id) {
  const confirmed = await showConfirm({
  title: "Hapus Jadwal",
  message: "Yakin ingin menghapus jadwal ini?",
  confirmText: "Hapus",
  cancelText: "Batal"
});

if (!confirmed) return;


  try {
    await apiRequest(`/schedules/${id}`, { method: "DELETE" });
    showPageMessage("Jadwal berhasil dihapus", "success");
    await loadSchedules();
  } catch (error) {
    showPageMessage(error.message, "error");
  }
}

cancelEditBtn.addEventListener("click", resetForm);
reloadBtn.addEventListener("click", loadSchedules);

resetForm();
loadInitialData();
