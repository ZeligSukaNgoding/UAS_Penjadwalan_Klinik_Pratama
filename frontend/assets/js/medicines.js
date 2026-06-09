requireAuth(["admin"]);

const medicineMasterForm = document.getElementById("medicineMasterForm");
const cancelMedicineEditBtn = document.getElementById("cancelMedicineEditBtn");
const reloadMedicinesBtn = document.getElementById("reloadMedicinesBtn");

let medicines = [];
let recommendations = [];

async function loadMedicines() {
  try {
    const result = await apiRequest("/medicines");
    medicines = result.data || [];
    renderMedicines();
  } catch (error) {
    alert(error.message);
  }
}

async function loadRecommendations() {
  try {
    const result = await apiRequest("/medicine-recommendations");
    recommendations = result.data || [];
    renderRecommendations();
  } catch (error) {
    alert(error.message);
  }
}

function renderMedicines() {
  const tbody = document.getElementById("medicinesBody");

  if (!medicines.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="empty-state">Belum ada data obat.</td></tr>`;
    return;
  }

  tbody.innerHTML = medicines
    .map((item) => `
      <tr>
        <td>${item.name}</td>
        <td>${item.default_dosage || "-"}</td>
        <td>${item.default_usage_rule || "-"}</td>
        <td>${item.is_active ? '<span class="badge done">Aktif</span>' : '<span class="badge cancelled">Tidak Aktif</span>'}</td>
        <td>
          <div class="action-row">
            <button class="btn btn-secondary btn-small" onclick="fillMedicineEditForm(${item.id})">Edit</button>
            <button class="btn btn-danger btn-small" onclick="deactivateMedicine(${item.id})">Nonaktifkan</button>
          </div>
        </td>
      </tr>
    `)
    .join("");
}

function renderRecommendations() {
  const tbody = document.getElementById("recommendationsBody");

  if (!recommendations.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="empty-state">Belum ada rekomendasi obat pasien.</td></tr>`;
    return;
  }

  tbody.innerHTML = recommendations
    .map((item) => `
      <tr>
        <td>${formatDate(item.created_at)}</td>
        <td>${item.medical_record_number}</td>
        <td>${item.patient_name}</td>
        <td>${item.doctor_name}</td>
        <td>${item.medicine_name}</td>
        <td>${item.dosage}</td>
        <td>${item.usage_rule}</td>
        <td>${item.duration || "-"}</td>
      </tr>
    `)
    .join("");
}

function fillMedicineEditForm(id) {
  const medicine = medicines.find((item) => item.id === id);
  if (!medicine) return;

  document.getElementById("medicineFormTitle").textContent = "Edit Obat";
  document.getElementById("medicineMasterId").value = medicine.id;
  document.getElementById("medicineName").value = medicine.name || "";
  document.getElementById("defaultDosage").value = medicine.default_dosage || "";
  document.getElementById("defaultUsageRule").value = medicine.default_usage_rule || "";
  document.getElementById("medicineNotes").value = medicine.notes || "";
  document.getElementById("medicineIsActive").value = medicine.is_active ? "true" : "false";
  document.querySelector(".edit-only-medicine").style.display = "grid";

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function resetMedicineForm() {
  medicineMasterForm.reset();
  document.getElementById("medicineMasterId").value = "";
  document.getElementById("medicineFormTitle").textContent = "Tambah Obat";
  document.querySelector(".edit-only-medicine").style.display = "none";
}

medicineMasterForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const id = document.getElementById("medicineMasterId").value;

  const payload = {
    name: document.getElementById("medicineName").value.trim(),
    default_dosage: document.getElementById("defaultDosage").value.trim(),
    default_usage_rule: document.getElementById("defaultUsageRule").value.trim(),
    notes: document.getElementById("medicineNotes").value.trim()
  };

  if (id) {
    payload.is_active = document.getElementById("medicineIsActive").value === "true";
  }

  try {
    if (id) {
      await apiRequest(`/medicines/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload)
      });
      showPageMessage("Data obat berhasil diperbarui", "success");
    } else {
      await apiRequest("/medicines", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      showPageMessage("Obat berhasil ditambahkan", "success");
    }

    resetMedicineForm();
    await loadMedicines();
  } catch (error) {
    showPageMessage(error.message, "error");
  }
});

async function deactivateMedicine(id) {
  const confirmed = await showConfirm({
  title: "Hapus Dokter",
  message: "Yakin ingin menghapus obat ini?",
  confirmText: "Hapus",
  cancelText: "Batal"
});

if (!confirmed) return;

  try {
    await apiRequest(`/medicines/${id}`, { method: "DELETE" });
    showPageMessage("Obat berhasil dinonaktifkan", "success");
    await loadMedicines();
  } catch (error) {
    showPageMessage(error.message, "error");
  }
}

cancelMedicineEditBtn.addEventListener("click", resetMedicineForm);
reloadMedicinesBtn.addEventListener("click", () => {
  loadMedicines();
  loadRecommendations();
});

setUserInfo();
resetMedicineForm();
loadMedicines();
loadRecommendations();
