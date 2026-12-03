/* Fursapedia — interaksi landing page */
(function () {
  "use strict";

  /* ---------- Submenu desktop (klik keyboard/touch) ---------- */
  document.querySelectorAll(".has-menu > .nav-link").forEach(function (trigger) {
    trigger.addEventListener("click", function (event) {
      event.preventDefault();
      var parent = trigger.parentElement;
      var open = parent.classList.contains("open");
      document.querySelectorAll(".has-menu.open").forEach(function (item) {
        if (item !== parent) {
          item.classList.remove("open");
          item.querySelector(".nav-link").setAttribute("aria-expanded", "false");
        }
      });
      parent.classList.toggle("open", !open);
      trigger.setAttribute("aria-expanded", String(!open));
    });
  });

  document.addEventListener("click", function (event) {
    if (event.target.closest(".has-menu")) return;
    document.querySelectorAll(".has-menu.open").forEach(function (item) {
      item.classList.remove("open");
      item.querySelector(".nav-link").setAttribute("aria-expanded", "false");
    });
  });

  /* ---------- Tab "Apa yang Bisa Anda Periksa" ---------- */
  var cards = Array.prototype.slice.call(
    document.querySelectorAll("#checkRow .check-card")
  );

  cards.forEach(function (card) {
    card.addEventListener("click", function () {
      cards.forEach(function (other) {
        var active = other === card;
        other.classList.toggle("active", active);
        other.setAttribute("aria-expanded", String(active));
      });
    });
  });

  /* ---------- Newsletter ---------- */
  var newsletter = document.querySelector(".newsletter-form");
  if (newsletter) {
    newsletter.addEventListener("submit", function (event) {
      event.preventDefault();
      var panel = newsletter.parentElement;
      newsletter.remove();
      var note = document.createElement("p");
      note.className = "form-done";
      note.textContent =
        "Terima kasih! Konfirmasi langganan sudah dikirim ke email Anda.";
      panel.appendChild(note);
    });
  }
})();
