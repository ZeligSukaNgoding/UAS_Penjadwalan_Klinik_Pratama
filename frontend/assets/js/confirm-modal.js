function showConfirm({
  title = "Konfirmasi",
  message = "Apakah Anda yakin?",
  confirmText = "Ya",
  cancelText = "Batal"
} = {}) {
  return new Promise((resolve) => {
    const oldModal = document.querySelector(".confirm-overlay");
    if (oldModal) oldModal.remove();

    const overlay = document.createElement("div");
    overlay.className = "confirm-overlay";

    overlay.innerHTML = `
      <div class="confirm-box" role="dialog" aria-modal="true">
        <div class="confirm-icon">!</div>
        <h3 class="confirm-title"></h3>
        <p class="confirm-message"></p>

        <div class="confirm-actions">
          <button type="button" class="confirm-btn confirm-cancel"></button>
          <button type="button" class="confirm-btn confirm-yes"></button>
        </div>
      </div>
    `;

    overlay.querySelector(".confirm-title").textContent = title;
    overlay.querySelector(".confirm-message").textContent = message;
    overlay.querySelector(".confirm-cancel").textContent = cancelText;
    overlay.querySelector(".confirm-yes").textContent = confirmText;

    document.body.appendChild(overlay);

    setTimeout(() => {
      overlay.classList.add("show");
    }, 10);

    let closed = false;

    function close(result) {
      if (closed) return;
      closed = true;

      overlay.classList.remove("show");

      setTimeout(() => {
        overlay.remove();
        document.removeEventListener("keydown", handleEscape);
        resolve(result);
      }, 200);
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        close(false);
      }
    }

    overlay.querySelector(".confirm-yes").addEventListener("click", () => close(true));
    overlay.querySelector(".confirm-cancel").addEventListener("click", () => close(false));

    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) {
        close(false);
      }
    });

    document.addEventListener("keydown", handleEscape);
  });
}