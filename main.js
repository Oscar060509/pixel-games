const SUPABASE_URL = "https://dkkcvukaeufergiaqnef.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRra2N2dWthZXVmZXJnaWFxbmVmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU3MjY4MDgsImV4cCI6MjExMTMwMjgwOH0.6B8LNvNnPOmcxiA7l3BVAshefK4qVe2CJH_U5baL4zI";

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

    let reference = String(Math.floor(Math.random() * 9) + 1);
    for (let i = 1; i < 16; i++) {
      reference += Math.floor(Math.random() * 10);
    }
    oxxoReferenceEl.textContent = reference;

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
     3. VALIDACIÓN DE FORMULARIOS Y ENVÍO A BASE DE DATOS SQL (SUPABASE)
     ========================================================================== */
  const quoteForm = document.querySelector(".quote-form");

  if (quoteForm) {
    quoteForm.setAttribute("novalidate", "true");

    const articlesContainer = document.getElementById("articulos");
    const articleCheckboxes = document.querySelectorAll('input[name="articulos[]"]');
    const articlesTotalEl = document.getElementById("articles-total");
    const oxxoOrderTotalEl = document.getElementById("oxxo-order-total");
    const submitBtn = quoteForm.querySelector('button[type="submit"]');

    let currentTotal = 0;

    const updateArticlesTotal = () => {
      currentTotal = 0;
      articleCheckboxes.forEach((cb) => {
        if (cb.checked) currentTotal += Number(cb.dataset.price || 0);
      });

      const formatted = currentTotal.toLocaleString("es-MX", {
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
        generateOxxoTicket();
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

    quoteForm.addEventListener("submit", async (e) => {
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
      const selectedItems = Array.from(articleCheckboxes)
        .filter((cb) => cb.checked)
        .map((cb) => cb.value)
        .join(", ");

      const isOxxo = Boolean(oxxoReferenceEl);
      const rawCard = cardNumberInput ? cardNumberInput.value.replace(/\s+/g, "") : "";

      const payload = {
        cliente_nombre: clientName,
        correo: fields.correo.el.value.trim(),
        telefono: fields.telefono.el.value.replace(/\s+/g, ""),
        articulos: selectedItems,
        plataforma: fields.plataforma.el.value,
        metodo_entrega: fields.metodo_entrega.el.value,
        comentarios: fields.comentarios.el.value.trim(),
        metodo_pago: isOxxo ? "OXXO" : "Tarjeta",
        referencia_oxxo: isOxxo ? oxxoReferenceEl.textContent : null,
        ultimos_digitos_tarjeta: !isOxxo && rawCard ? rawCard.slice(-4) : null,
        total: currentTotal,
      };

      const originalBtnText = submitBtn ? submitBtn.textContent : "";
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Guardando pedido...";
      }

      try {
        const response = await fetch(`${SUPABASE_URL}/rest/v1/ordenes`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: SUPABASE_ANON_KEY,
            Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
            Prefer: "return=minimal",
          },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          throw new Error(`Error HTTP ${response.status}`);
        }

        formAlert.className = "form-alert form-alert--success";
        formAlert.textContent = isOxxo
          ? `¡Orden OXXO guardada en base de datos para ${clientName}! Presenta el código de barras (${oxxoReferenceEl.textContent}) en caja.`
          : `¡Pago con tarjeta aprobado y registrado, ${clientName}! Tu compra en Pixel Games ha sido confirmada.`;
        formAlert.style.display = "block";

        quoteForm.reset();
        updateArticlesTotal();
        generateOxxoTicket();
        Object.values(fields).forEach(({ el }) => {
          if (el) el.classList.remove("input-valid", "input-error");
        });
      } catch (error) {
        console.error("Error al guardar en Supabase:", error);
        formAlert.className = "form-alert form-alert--error";
        formAlert.textContent = "Hubo un problema al conectar con la base de datos. Revisa la consola (F12).";
        formAlert.style.display = "block";
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = originalBtnText;
        }
        formAlert.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });
  }
});

// =======================================================
// TEMPORIZADOR DE PAGO OXXO (CUENTA REGRESIVA EN VIVO)
// =======================================================
document.addEventListener("DOMContentLoaded", () => {
  const timerEl = document.getElementById("oxxo-timer");
  if (!timerEl) return;

  // 67 horas, 59 minutos y 50 segundos expresados en segundos totales
  const DURACION_SEGUNDOS = (67 * 3600) + (59 * 60) + 50;
  const STORAGE_KEY = "pixel_games_oxxo_deadline";

  let fechaLimite = localStorage.getItem(STORAGE_KEY);
  if (!fechaLimite || Number(fechaLimite) <= Date.now()) {
    fechaLimite = Date.now() + DURACION_SEGUNDOS * 1000;
    localStorage.setItem(STORAGE_KEY, fechaLimite);
  } else {
    fechaLimite = Number(fechaLimite);
  }

  function actualizarReloj() {
    const restanteMs = fechaLimite - Date.now();

    if (restanteMs <= 0) {
      timerEl.textContent = "00:00:00";
      const submitBtn = document.querySelector(".quote-form .btn-primary");
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Tiempo de pago expirado";
      }
      clearInterval(intervalo);
      return;
    }

    const totalSegundos = Math.floor(restanteMs / 1000);
    const horas = String(Math.floor(totalSegundos / 3600)).padStart(2, "0");
    const minutos = String(Math.floor((totalSegundos % 3600) / 60)).padStart(2, "0");
    const segundos = String(totalSegundos % 60).padStart(2, "0");

    timerEl.textContent = `${horas}:${minutos}:${segundos}`;
  }

  actualizarReloj();
  const intervalo = setInterval(actualizarReloj, 1000);
});