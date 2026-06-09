requireAuth(["admin"]);

const doctorForm = document.getElementById("doctorForm");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const reloadBtn = document.getElementById("reloadBtn");

let doctors = [];

async function loadDoctors() {
  try {
    const result = await apiRequest("/doctors");
    doctors = result.data || [];
    renderDoctors();
  } catch (error) {
    alert(error.message);
  }
}

function renderDoctors() {
  const tbody = document.getElementById("doctorsBody");

  if (!doctors.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="empty-state">Belum ada data dokter.</td></tr>`;
    return;
  }

  tbody.innerHTML = doctors
    .map((item) => `
      <tr>
        <td>${item.name}</td>
        <td>${item.email}</td>
        <td>${item.specialization || "-"}</td>
        <td>${item.room || "-"}</td>
        <td>${Number(item.is_active) === 1 ? "Aktif" : "Tidak Aktif"}</td>
        <td>
          <div class="action-row">
            <button class="btn btn-secondary btn-small" onclick="fillEditForm(${item.id})">Edit</button>
            <button class="btn btn-danger btn-small" onclick="deleteDoctor(${item.id})">Hapus</button>
          </div>
        </td>
      </tr>
    `)
    .join("");
}

function fillEditForm(id) {
  const doctor = doctors.find((item) => item.id === id);
  if (!doctor) return;

  document.getElementById("formTitle").textContent = "Edit Dokter";
  document.getElementById("doctorId").value = doctor.id;
  document.getElementById("name").value = doctor.name || "";
  document.getElementById("email").value = doctor.email || "";
  document.getElementById("password").value = "";
  document.getElementById("phone").value = doctor.phone || "";
  document.getElementById("address").value = doctor.address || "";
  document.getElementById("specialization").value = doctor.specialization || "";
  document.getElementById("room").value = doctor.room || "";
  document.getElementById("isActive").value = Number(doctor.is_active) === 1 ? "1" : "0";
  document.querySelector(".password-field").style.display = "none";

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function resetForm() {
  doctorForm.reset();
  document.getElementById("doctorId").value = "";
  document.getElementById("formTitle").textContent = "Tambah Dokter";
  document.querySelector(".password-field").style.display = "grid";
  document.getElementById("isActive").value = "1";
}

doctorForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const id = document.getElementById("doctorId").value;

  const payload = {
    name: document.getElementById("name").value.trim(),
    email: document.getElementById("email").value.trim(),
    phone: document.getElementById("phone").value.trim(),
    address: document.getElementById("address").value.trim(),
    specialization: document.getElementById("specialization").value.trim(),
    room: document.getElementById("room").value.trim(),
    is_active: Number(document.getElementById("isActive").value) === 1 ? 1 : 0
  };

  if (!id) {
    payload.password = document.getElementById("password").value.trim();
  }

  try {
    if (id) {
      await apiRequest(`/doctors/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload)
      });
      showPageMessage("Data dokter berhasil diperbarui", "success");
    } else {
      await apiRequest("/doctors", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      showPageMessage("Dokter berhasil ditambahkan", "success");
    }

    resetForm();
    await loadDoctors();
  } catch (error) {
    showPageMessage(error.message, "error");
  }
});

async function deleteDoctor(id) {
  const confirmed = await showConfirm({
  title: "Hapus Dokter",
  message: "Yakin ingin menghapus dokter ini?",
  confirmText: "Hapus",
  cancelText: "Batal"
});

if (!confirmed) return;

  try {
    await apiRequest(`/doctors/${id}`, { method: "DELETE" });
    showPageMessage("Dokter berhasil dihapus", "success");
    await loadDoctors();
  } catch (error) {
    showPageMessage(error.message, "error");
  }
}

cancelEditBtn.addEventListener("click", resetForm);
reloadBtn.addEventListener("click", loadDoctors);

loadDoctors();
