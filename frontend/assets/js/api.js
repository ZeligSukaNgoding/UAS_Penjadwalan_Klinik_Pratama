const API_BASE_URL = "http://localhost:5000/api";

function getToken() {
  return localStorage.getItem("token");
}

function getStoredUser() {
  const user = localStorage.getItem("user");
  return user ? JSON.parse(user) : null;
}

function getLoginPath() {
  return window.location.pathname.includes("/pages/") ? "../login.html" : "login.html";
}

function getDashboardPath(role) {
  const prefix = window.location.pathname.includes("/pages/") ? "../" : "";

  if (role === "admin") return `${prefix}admin-dashboard.html`;
  if (role === "doctor") return `${prefix}doctor-dashboard.html`;
  if (role === "patient") return `${prefix}patient-dashboard.html`;

  return `${prefix}login.html`;
}

function redirectByRole(role) {
  window.location.href = getDashboardPath(role);
}

function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  window.location.href = getLoginPath();
}

async function apiRequest(endpoint, options = {}) {
  const token = getToken();
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {})
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers
  });

  let result = null;

  try {
    result = await response.json();
  } catch (error) {
    result = { message: "Response server tidak valid" };
  }

  if (!response.ok) {
    if (response.status === 401) {
      logout();
    }

    const error = new Error(result.message || "Request gagal");
    error.status = response.status;
    error.data = result;
    throw error;
  }

  return result;
}

function setUserInfo() {
  const userInfo = document.getElementById("userInfo");
  const user = getStoredUser();

  if (userInfo && user) {
    userInfo.textContent = `${user.name} • ${user.role}`;
  }
}

function formatDate(dateString) {
  if (!dateString) return "-";
  const date = new Date(dateString);
  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function formatTime(timeString) {
  if (!timeString) return "-";
  return String(timeString).slice(0, 5);
}

function formatDateInput(dateString) {
  if (!dateString) return "";
  return String(dateString).slice(0, 10);
}

function statusLabel(status) {
  const labels = {
    scheduled: "Terjadwal",
    waiting: "Menunggu",
    done: "Selesai",
    absent: "Tidak Hadir",
    cancelled: "Dibatalkan"
  };

  return labels[status] || status;
}

function statusBadge(status) {
  return `<span class="badge ${status}">${statusLabel(status)}</span>`;
}

function showPageMessage(message, type = "success") {
  const messageElement = document.getElementById("message");
  if (!messageElement) return;

  messageElement.textContent = message;
  messageElement.className = `message left ${type}`;

  setTimeout(() => {
    messageElement.textContent = "";
    messageElement.className = "message left";
  }, 3500);
}
