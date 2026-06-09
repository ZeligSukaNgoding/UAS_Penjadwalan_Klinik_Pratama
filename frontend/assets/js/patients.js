requireAuth(["admin"]);

const patientForm = document.getElementById("patientForm");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const reloadBtn = document.getElementById("reloadBtn");

let patients = [];

async function loadPatients() {
  try {
    const result = await apiRequest("/patients");
    patients = result.data || [];
    renderPatients();
  } catch (error) {
    alert(error.message);
  }
}

function renderPatients() {
  const tbody = document.getElementById("patientsBody");

  if (!patients.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="empty-state">Belum ada data pasien.</td></tr>`;
    return;
  }

  tbody.innerHTML = patients
    .map((item) => `
      <tr>
        <td>${item.medical_record_number}</td>
        <td>${item.name}</td>
        <td>${item.email}</td>
        <td>${item.phone || "-"}</td>
        <td>${formatDate(item.birth_date)}</td>
        <td>${item.gender === "male" ? "Laki-laki" : "Perempuan"}</td>
        <td>
          <div class="action-row">
            <button class="btn btn-secondary btn-small" onclick="fillEditForm(${item.id})">Edit</button>
            <button class="btn btn-danger btn-small" onclick="deletePatient(${item.id})">Hapus</button>
          </div>
        </td>
      </tr>
    `)
    .join("");
}

function fillEditForm(id) {
  const patient = patients.find((item) => item.id === id);
  if (!patient) return;

  document.getElementById("formTitle").textContent = "Edit Pasien";
  document.getElementById("patientId").value = patient.id;
  document.getElementById("name").value = patient.name || "";
  document.getElementById("email").value = patient.email || "";
  document.getElementById("phone").value = patient.phone || "";
  document.getElementById("address").value = patient.address || "";
  document.getElementById("medicalRecord").value = patient.medical_record_number || "";
  document.getElementById("birthDate").value = formatDateInput(patient.birth_date);
  document.getElementById("gender").value = patient.gender || "";

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function resetForm() {
  patientForm.reset();
  document.getElementById("patientId").value = "";
  document.getElementById("formTitle").textContent = "Tambah Pasien";
}

patientForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const id = document.getElementById("patientId").value;

  const payload = {
    name: document.getElementById("name").value.trim(),
    email: document.getElementById("email").value.trim(),
    phone: document.getElementById("phone").value.trim(),
    address: document.getElementById("address").value.trim(),
    medical_record_number: document.getElementById("medicalRecord").value.trim(),
    birth_date: document.getElementById("birthDate").value,
    gender: document.getElementById("gender").value
  };


  try {
    if (id) {
      await apiRequest(`/patients/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload)
      });
      showPageMessage("Data pasien berhasil diperbarui", "success");
    } else {
      await apiRequest("/patients", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      showPageMessage("Pasien berhasil ditambahkan", "success");
    }

    resetForm();
    await loadPatients();
  } catch (error) {
    showPageMessage(error.message, "error");
  }
});

async function deletePatient(id) {
  const confirmed = await showConfirm({
  title: "Hapus Dokter",
  message: "Yakin ingin menghapus pasien ini?",
  confirmText: "Hapus",
  cancelText: "Batal"
});

if (!confirmed) return;

  try {
    await apiRequest(`/patients/${id}`, { method: "DELETE" });
    showPageMessage("Pasien berhasil dihapus", "success");
    await loadPatients();
  } catch (error) {
    showPageMessage(error.message, "error");
  }
}

cancelEditBtn.addEventListener("click", resetForm);
reloadBtn.addEventListener("click", loadPatients);

loadPatients();
