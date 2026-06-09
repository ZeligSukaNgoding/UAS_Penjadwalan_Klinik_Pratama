const loginForm = document.getElementById("loginForm");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const loginButton = document.getElementById("loginButton");
const messageElement = document.getElementById("message");

const expectedRole = loginForm ? loginForm.dataset.expectedRole : null;
const defaultButtonText = loginForm ? loginForm.dataset.buttonText || "Login" : "Login";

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

loginForm.addEventListener("submit", async function (event) {
  event.preventDefault();

  const email = emailInput.value.trim();
  const password = passwordInput.value.trim();

  if (!email || !password) {
    showMessage("Email dan password wajib diisi", "error");
    return;
  }

  try {
    loginButton.disabled = true;
    loginButton.textContent = "Memproses...";
    showMessage("", "");

    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ email, password })
    });

    const result = await response.json();

    if (!response.ok) {
      showMessage(result.message || "Login gagal", "error");
      return;
    }

    if (expectedRole && result.user.role !== expectedRole) {
      showMessage(`Akun ini bukan role ${expectedRole}. Silakan pilih halaman login yang sesuai.`, "error");
      return;
    }

    localStorage.setItem("token", result.token);
    localStorage.setItem("user", JSON.stringify(result.user));

    showMessage("Login berhasil, mengalihkan halaman...", "success");

    setTimeout(() => {
      redirectByRole(result.user.role);
    }, 600);
  } catch (error) {
    showMessage("Tidak dapat terhubung ke server backend", "error");
  } finally {
    loginButton.disabled = false;
    loginButton.textContent = defaultButtonText;
  }
});
  
checkExistingLogin();
