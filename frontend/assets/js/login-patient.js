const patientLoginForm = document.getElementById("patientLoginForm");
const medicalRecordInput = document.getElementById("medical_record_number");
const birthDateInput = document.getElementById("birth_date");
const loginButton = document.getElementById("loginButton");
const messageElement = document.getElementById("message");

function showMessage(message, type) {
  messageElement.textContent = message;
  messageElement.className = `message ${type}`;
}

function checkExistingLogin() {
  const token = getToken();
  const user = getStoredUser();

  if (token && user) {
    redirectByRole(user.role);
  }
}

patientLoginForm.addEventListener("submit", async function (event) {
  event.preventDefault();

  const medical_record_number = medicalRecordInput.value.trim();
  const birth_date = birthDateInput.value.trim();

  if (!medical_record_number || !birth_date) {
    showMessage("Nomor rekam medis dan tanggal lahir wajib diisi", "error");
    return;
  }

  try {
    loginButton.disabled = true;
    loginButton.textContent = "Memproses...";
    showMessage("", "");

    const response = await fetch(`${API_BASE_URL}/auth/patient-login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ medical_record_number, birth_date })
    });

    const result = await response.json();

    if (!response.ok) {
      showMessage(result.message || "Login pasien gagal", "error");
      return;
    }

    localStorage.setItem("token", result.token);
    localStorage.setItem("user", JSON.stringify(result.user));

    showMessage("Login berhasil, mengalihkan halaman...", "success");

    setTimeout(() => {
      window.location.href = "patient-dashboard.html";
    }, 600);
  } catch (error) {
    showMessage("Tidak dapat terhubung ke server backend", "error");
  } finally {
    loginButton.disabled = false;
    loginButton.textContent = "Login Pasien";
  }
});

checkExistingLogin();
