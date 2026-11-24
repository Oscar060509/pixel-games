document.addEventListener("DOMContentLoaded", () => {
  /* ==========================================================================
     1. MENÚ HAMBURGUESA INTERACTIVO PARA MÓVILES (EVENTO CLICK)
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

    // Cerrar menú automáticamente al hacer clic en un enlace
    navMenu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.classList.remove("is-active");
        navMenu.classList.remove("is-open");
      });
    });
  }

  /* ==========================================================================
     2. VALIDACIÓN COMPLETA DEL FORMULARIO DE CONTACTO / APARTADOS
     ========================================================================== */
  const quoteForm = document.querySelector(".quote-form");

  if (quoteForm) {
    // Desactivar burbujas nativas del navegador para usar mensajes visuales propios
    quoteForm.setAttribute("novalidate", "true");

    const fields = {
      nombre: {
        el: document.getElementById("nombre"),
        validate: (val) => {
          if (!val.trim()) return "El nombre completo es obligatorio.";
          if (val.trim().length < 3) return "Ingresa al menos 3 caracteres.";
          if (!/^[a-zA-ZÀ-ÿ\s]{3,80}$/.test(val.trim())) {
            return "El nombre solo debe contener letras y espacios.";
          }
          return "";
        },
      },
      correo: {
        el: document.getElementById("correo"),
        validate: (val) => {
          if (!val.trim()) return "El correo electrónico es obligatorio.";
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
          if (!emailRegex.test(val.trim())) {
            return "Ingresa un correo electrónico válido (ej. usuario@dominio.com).";
          }
          return "";
        },
      },
      telefono: {
        el: document.getElementById("telefono"),
        validate: (val) => {
          const cleanPhone = val.replace(/\s+/g, "");
          if (!cleanPhone) return "El teléfono o WhatsApp es obligatorio.";
          if (!/^\d{10}$/.test(cleanPhone)) {
            return "El teléfono debe contener exactamente 10 dígitos numéricos.";
          }
          return "";
        },
      },
      tipo_solicitud: {
        el: document.getElementById("tipo_solicitud"),
        validate: (val) => (!val ? "Selecciona el tipo de trámite que deseas realizar." : ""),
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
          if (!val.trim()) return "Indica el producto o detalles de tu solicitud.";
          if (val.trim().length < 10) {
            return "Describe tu solicitud con al menos 10 caracteres.";
          }
          return "";
        },
      },
    };

    // Contenedor de alerta general (éxito / error global)
    let formAlert = document.getElementById("form-alert");
    if (!formAlert) {
      formAlert = document.createElement("div");
      formAlert.id = "form-alert";
      formAlert.className = "form-alert";
      formAlert.setAttribute("role", "alert");
      quoteForm.prepend(formAlert);
    }

    // Mostrar u ocultar error visual en cada campo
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
        inputEl.setAttribute("aria-invalid", "true");
        errorSpan.textContent = message;
        errorSpan.style.display = "block";
      } else {
        inputEl.classList.remove("input-error");
        inputEl.classList.add("input-valid");
        inputEl.removeAttribute("aria-invalid");
        errorSpan.textContent = "";
        errorSpan.style.display = "none";
      }
    };

    // Validación en tiempo real al salir del campo (blur) o escribir (input)
    Object.values(fields).forEach(({ el, validate }) => {
      if (!el) return;
      el.addEventListener("blur", () => setFieldError(el, validate(el.value)));
      el.addEventListener("input", () => {
        if (el.classList.contains("input-error")) {
          setFieldError(el, validate(el.value));
        }
      });
    });

    // Validación completa al enviar (submit)
    quoteForm.addEventListener("submit", (e) => {
      e.preventDefault();
      let isFormValid = true;
      let firstInvalidField = null;

      Object.values(fields).forEach(({ el, validate }) => {
        if (!el) return;
        const errorMessage = validate(el.value);
        setFieldError(el, errorMessage);
        if (errorMessage) {
          isFormValid = false;
          if (!firstInvalidField) firstInvalidField = el;
        }
      });

      if (!isFormValid) {
        formAlert.className = "form-alert form-alert--error";
        formAlert.textContent = "Por favor corrige los campos marcados en rojo antes de enviar.";
        formAlert.style.display = "block";
        if (firstInvalidField) firstInvalidField.focus();
        return;
      }

      // Envío exitoso simulado
      const clientName = fields.nombre.el.value.trim();
      formAlert.className = "form-alert form-alert--success";
      formAlert.textContent = `¡Solicitud enviada con éxito, ${clientName}! Nos pondremos en contacto contigo a la brevedad.`;
      formAlert.style.display = "block";

      quoteForm.reset();
      Object.values(fields).forEach(({ el }) => {
        if (el) el.classList.remove("input-valid", "input-error");
      });

      formAlert.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }
});