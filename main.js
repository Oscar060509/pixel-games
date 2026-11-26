const SUPABASE_URL = "https://dkkcvukaeufergiaqnef.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_vs0NRQOIKRcDQQ64OViheQ_djYLOKVU";
document.addEventListener("DOMContentLoaded", () => {
  /* ==========================================================================
     1. MENÚ HAMBURGUESA INTERACTIVO PARA MÓVILES
     ========================================================================== */
  const menuToggle = document.querySelector(".menu-toggle");
  const navMenu = document.querySelector(".main-nav");

  if (menuToggle && navMenu) {
    menuToggle.addEventListener("click", () => {
      const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!isExpanded));
      menuToggle.classList.toggle("is-active");
      navMenu.classList.toggle("is-open");
    });

    navMenu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.classList.remove("is-active");
        navMenu.classList.remove("is-open");
      });
    });
  }

  /* ==========================================================================
     2. GENERADOR DE CÓDIGO DE BARRAS Y 16 NÚMEROS RANDOM PARA OXXO
     ========================================================================== */
  const oxxoBarcodeEl = document.getElementById("oxxo-barcode");
  const oxxoReferenceEl = document.getElementById("oxxo-reference");

  const generateOxxoTicket = () => {
    if (!oxxoBarcodeEl || !oxxoReferenceEl) return;

    // Generar serie de 16 números aleatorios (empezando con 3600 como referencia OXXO)
    let reference = "3600";
    for (let i = 0; i < 12; i++) {
      reference += Math.floor(Math.random() * 10);
    }
    oxxoReferenceEl.textContent = reference;

    // Generar barras aleatorias
    oxxoBarcodeEl.innerHTML = "";
    const widths = [2, 3, 5, 7];
    for (let i = 0; i < 56; i++) {
      const bar = document.createElement("span");
      bar.className = i % 2 === 0 ? "bar" : "space";
      const randomW = widths[Math.floor(Math.random() * widths.length)];
      bar.style.width = `${randomW}px`;
      oxxoBarcodeEl.appendChild(bar);
    }
  };

  generateOxxoTicket();

  /* ==========================================================================
     3. VALIDACIÓN DE FORMULARIOS (TARJETA Y OXXO)
     ========================================================================== */
  const quoteForm = document.querySelector(".quote-form");

  if (quoteForm) {
    quoteForm.setAttribute("novalidate", "true");

    const articlesContainer = document.getElementById("articulos");
    const articleCheckboxes = document.querySelectorAll('input[name="articulos[]"]');
    const articlesTotalEl = document.getElementById("articles-total");
    const oxxoOrderTotalEl = document.getElementById("oxxo-order-total");

    // Calcular total en vivo
    const updateArticlesTotal = () => {
      let total = 0;
      articleCheckboxes.forEach((cb) => {
        if (cb.checked) total += Number(cb.dataset.price || 0);
      });

      const formatted = total.toLocaleString("es-MX", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

      if (articlesTotalEl) {
        articlesTotalEl.innerHTML = `Total estimado: <strong>$${formatted} MXN</strong>`;
      }
      if (oxxoOrderTotalEl) {
        oxxoOrderTotalEl.textContent = `Total del pedido: MX$${formatted}`;
      }
    };

    // Formateo automático de tarjeta (espacios cada 4 dígitos y barra en MM/AA)
    const cardNumberInput = document.getElementById("numero_tarjeta");
    if (cardNumberInput) {
      cardNumberInput.addEventListener("input", (e) => {
        const digits = e.target.value.replace(/\D/g, "").slice(0, 16);
        e.target.value = digits.replace(/(\d{4})(?=\d)/g, "$1 ");
      });
    }

    const cardExpInput = document.getElementById("expiracion_tarjeta");
    if (cardExpInput) {
      cardExpInput.addEventListener("input", (e) => {
        const digits = e.target.value.replace(/\D/g, "").slice(0, 4);
        e.target.value = digits.length >= 3 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
      });
    }

    // Reglas de validación (solo para los campos que existen en la página actual)
    const fields = {
      nombre: {
        el: document.getElementById("nombre"),
        validate: (val) => {
          if (!val.trim()) return "El nombre completo es obligatorio.";
          if (!/^[a-zA-ZÀ-ÿ\s]{3,80}$/.test(val.trim())) {
            return "Ingresa un nombre válido (mínimo 3 letras).";
          }
          return "";
        },
      },
      correo: {
        el: document.getElementById("correo"),
        validate: (val) => {
          if (!val.trim()) return "El correo electrónico es obligatorio.";
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val.trim())) {
            return "Ingresa un correo electrónico válido.";
          }
          return "";
        },
      },
      telefono: {
        el: document.getElementById("telefono"),
        validate: (val) => {
          const clean = val.replace(/\s+/g, "");
          if (!clean) return "El teléfono o WhatsApp es obligatorio.";
          if (!/^\d{10}$/.test(clean)) return "Debe contener exactamente 10 dígitos.";
          return "";
        },
      },
      articulos: {
        el: articlesContainer,
        validate: () => {
          const count = Array.from(articleCheckboxes).filter((cb) => cb.checked).length;
          return count === 0 ? "Selecciona al menos un artículo de la tienda." : "";
        },
      },
      plataforma: {
        el: document.getElementById("plataforma"),
        validate: (val) => (!val ? "Selecciona una plataforma de interés." : ""),
      },
      metodo_entrega: {
        el: document.getElementById("metodo_entrega"),
        validate: (val) => (!val ? "Selecciona una modalidad de entrega." : ""),
      },
      comentarios: {
        el: document.getElementById("comentarios"),
        validate: (val) => {
          if (!val.trim()) return "Indica detalles adicionales o dirección de entrega.";
          if (val.trim().length < 10) return "Escribe al menos 10 caracteres.";
          return "";
        },
      },
      titular_tarjeta: {
        el: document.getElementById("titular_tarjeta"),
        validate: (val) => {
          if (!val.trim() || val.trim().length < 3) return "Ingresa el nombre del titular.";
          return "";
        },
      },
      numero_tarjeta: {
        el: cardNumberInput,
        validate: (val) => {
          const digits = val.replace(/\s+/g, "");
          if (!/^\d{16}$/.test(digits)) return "Ingresa los 16 dígitos de tu tarjeta.";
          return "";
        },
      },
      expiracion_tarjeta: {
        el: cardExpInput,
        validate: (val) => {
          if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(val.trim())) return "Formato inválido (MM/AA).";
          return "";
        },
      },
      cvv_tarjeta: {
        el: document.getElementById("cvv_tarjeta"),
        validate: (val) => {
          if (!/^\d{3,4}$/.test(val.trim())) return "CVV inválido (3 o 4 dígitos).";
          return "";
        },
      },
    };

    const formAlert = document.createElement("div");
    formAlert.id = "form-alert";
    formAlert.className = "form-alert";
    formAlert.setAttribute("role", "alert");
    quoteForm.prepend(formAlert);

    const setFieldError = (inputEl, message) => {
      let errorSpan = inputEl.nextElementSibling;
      if (!errorSpan || !errorSpan.classList.contains("error-message")) {
        errorSpan = document.createElement("span");
        errorSpan.className = "error-message";
        inputEl.insertAdjacentElement("afterend", errorSpan);
      }

      if (message) {
        inputEl.classList.add("input-error");
        inputEl.classList.remove("input-valid");
        errorSpan.textContent = message;
        errorSpan.style.display = "block";
      } else {
        inputEl.classList.remove("input-error");
        inputEl.classList.add("input-valid");
        errorSpan.textContent = "";
        errorSpan.style.display = "none";
      }
    };

    articleCheckboxes.forEach((cb) => {
      cb.addEventListener("change", () => {
        updateArticlesTotal();
        if (articlesContainer) setFieldError(articlesContainer, fields.articulos.validate());
      });
    });

    Object.entries(fields).forEach(([key, { el, validate }]) => {
      if (!el || key === "articulos") return;
      el.addEventListener("blur", () => setFieldError(el, validate(el.value)));
      el.addEventListener("input", () => {
        if (el.classList.contains("input-error")) setFieldError(el, validate(el.value));
      });
    });

    quoteForm.addEventListener("submit", (e) => {
      e.preventDefault();
      let isFormValid = true;
      let firstInvalidField = null;

      Object.values(fields).forEach(({ el, validate }) => {
        if (!el) return;
        const errorMessage = validate(el.value || "");
        setFieldError(el, errorMessage);
        if (errorMessage) {
          isFormValid = false;
          if (!firstInvalidField) firstInvalidField = el;
        }
      });

      if (!isFormValid) {
        formAlert.className = "form-alert form-alert--error";
        formAlert.textContent = "Por favor corrige los campos marcados en rojo antes de continuar.";
        formAlert.style.display = "block";
        if (firstInvalidField) firstInvalidField.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }

      const clientName = fields.nombre.el.value.trim();
      formAlert.className = "form-alert form-alert--success";
      formAlert.textContent = oxxoReferenceEl
        ? `¡Orden OXXO generada para ${clientName}! Presenta el código de barras (${oxxoReferenceEl.textContent}) en caja para completar tu compra.`
        : `¡Pago con tarjeta aprobado, ${clientName}! Tu compra en Pixel Games ha sido confirmada.`;
      formAlert.style.display = "block";

      quoteForm.reset();
      updateArticlesTotal();
      generateOxxoTicket();
      Object.values(fields).forEach(({ el }) => {
        if (el) el.classList.remove("input-valid", "input-error");
      });

      formAlert.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }
});