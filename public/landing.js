/* Fursapedia — interaksi landing page */
(function () {
  "use strict";

  var header = document.getElementById("siteHeader");
  var menuToggle = document.getElementById("menuToggle");
  var mobileMenu = document.getElementById("mobileMenu");
  var isMobile = function () {
    return window.matchMedia("(max-width: 960px)").matches;
  };

  /* ---------- Header sticky: solid saat halaman digulir ---------- */
  var onScroll = function () {
    header.classList.toggle("is-scrolled", window.scrollY > 24);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- Dropdown menu mobile ---------- */
  function closeMenu() {
    mobileMenu.hidden = true;
    mobileMenu.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Buka menu");
    header.classList.remove("menu-active");
    document.body.classList.remove("menu-open");
  }

  function openMenu() {
    mobileMenu.hidden = false;
    mobileMenu.classList.add("open");
    menuToggle.setAttribute("aria-expanded", "true");
    menuToggle.setAttribute("aria-label", "Tutup menu");
    header.classList.add("menu-active");
    document.body.classList.add("menu-open");
  }

  menuToggle.addEventListener("click", function () {
    if (mobileMenu.hidden) {
      openMenu();
    } else {
      closeMenu();
    }
  });

  mobileMenu.addEventListener("click", function (event) {
    if (event.target.closest("a")) closeMenu();
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeMenu();
  });

  document.addEventListener("click", function (event) {
    if (mobileMenu.hidden) return;
    if (header.contains(event.target)) return;
    closeMenu();
  });

  window.addEventListener("resize", function () {
    if (!isMobile()) closeMenu();
  });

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

  /* ---------- Hero search -> scroll ke direktori ---------- */
  var search = document.querySelector(".hero-search");
  if (search) {
    search.addEventListener("submit", function (event) {
      event.preventDefault();
      var input = document.getElementById("heroSearch");
      var target = document.getElementById("direktori");
      if (target) target.scrollIntoView({ behavior: "smooth" });
      if (input && input.value.trim() === "") {
        var dirSearch = document.querySelector(".filter-search input");
        if (dirSearch) window.setTimeout(function () { dirSearch.focus(); }, 550);
      }
    });
  }
})();
