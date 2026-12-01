const SUPABASE_URL = "https://dkkcvukaeufergiaqnef.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRra2N2dWthZXVmZXJnaWFxbmVmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU3MjY4MDgsImV4cCI6MjExMTMwMjgwOH0.6B8LNvNnPOmcxiA7l3BVAshefK4qVe2CJH_U5baL4zI";

document.addEventListener("DOMContentLoaded", () => {
  const formatMXN = (amount) =>
    amount.toLocaleString("es-MX", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  // Mapa en memoria del stock actual leído desde Supabase
  let liveStockMap = {};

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
     2. FILTRO DE CATEGORÍAS EN EL CATÁLOGO (productos.html)
     ========================================================================== */
  const filterButtons = document.querySelectorAll(".filter-tags [data-filter]");
  const productItems = document.querySelectorAll(".products-grid > li[data-category]");

  if (filterButtons.length > 0 && productItems.length > 0) {
    filterButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        filterButtons.forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");

        const selectedCategory = btn.dataset.filter;
        productItems.forEach((item) => {
          if (selectedCategory === "todos" || item.dataset.category === selectedCategory) {
            item.style.display = "";
          } else {
            item.style.display = "none";
          }
        });
      });
    });
  }

  /* ==========================================================================
     3. STOCK DINÁMICO EN VIVO DESDE SUPABASE
     ========================================================================== */
  const normalizeName = (str) => str.toLowerCase().trim();

  const findProductStock = (productName) => {
    const target = normalizeName(productName);
    if (Object.prototype.hasOwnProperty.call(liveStockMap, target)) {
      return liveStockMap[target];
    }
    const matchedKey = Object.keys(liveStockMap).find(
      (k) => target.includes(k) || k.includes(target)
    );
    return matchedKey !== undefined ? liveStockMap[matchedKey] : null;
  };

  const renderLiveStockBadges = () => {
    const productCards = document.querySelectorAll(".product-card");
    if (productCards.length === 0) return;

    productCards.forEach((card) => {
      const addBtn = card.querySelector(".btn-add-cart");
      const descEl = card.querySelector(".product-desc");
      if (!addBtn || !descEl) return;

      const productName = addBtn.dataset.name;
      const stock = findProductStock(productName);
      if (stock === null) return;

      let stockBadge = card.querySelector(".stock-pill");
      if (!stockBadge) {
        stockBadge = document.createElement("span");
        stockBadge.className = "stock-pill";
        descEl.insertAdjacentElement("afterend", stockBadge);
      }

      if (stock <= 0) {
        stockBadge.className = "stock-pill stock-pill--out";
        stockBadge.textContent = "● Agotado (0 disponibles)";
        addBtn.disabled = true;
        addBtn.textContent = "Sin stock";
      } else if (stock <= 3) {
        stockBadge.className = "stock-pill stock-pill--low";
        stockBadge.textContent = `● ¡Últimas ${stock} unidades!`;
        addBtn.disabled = false;
        addBtn.textContent = "Comprar";
      } else {
        stockBadge.className = "stock-pill stock-pill--ok";
        stockBadge.textContent = `● En stock: ${stock} disponibles`;
        addBtn.disabled = false;
        addBtn.textContent = "Comprar";
      }
    });
  };

  const fetchLiveStockFromSupabase = async () => {
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/productos?select=nombre,stock`, {
        method: "GET",
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        },
      });
      if (!res.ok) return;

      const rows = await res.json();
      liveStockMap = {};
      rows.forEach((row) => {
        if (row.nombre) {
          liveStockMap[normalizeName(row.nombre)] = Number(row.stock ?? 0);
        }
      });

      renderLiveStockBadges();
    } catch (err) {
      console.error("No se pudo cargar el stock en vivo:", err);
    }
  };

  /* ==========================================================================
     4. CARRITO DE COMPRAS PERSISTENTE (localStorage)
     ========================================================================== */
  const CART_KEY = "pixel_games_cart";

  const getCart = () => {
    try {
      return JSON.parse(localStorage.getItem(CART_KEY)) || [];
    } catch {
      return [];
    }
  };

  const saveCart = (cart) => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  };

  const getCartTotal = (cart) =>
    cart.reduce((sum, item) => sum + Number(item.price) * Number(item.qty), 0);

  const getCartCount = (cart) =>
    cart.reduce((sum, item) => sum + Number(item.qty), 0);

  const cartDrawer = document.getElementById("cart-drawer");
  const cartBackdrop = document.getElementById("cart-backdrop");
  const openCartBtn = document.getElementById("open-cart-btn");
  const closeCartBtn = document.getElementById("close-cart-btn");
  const cartCountBadge = document.getElementById("cart-count-badge");
  const cartItemsContainer = document.getElementById("cart-items-container");
  const cartDrawerTotal = document.getElementById("cart-drawer-total");
  const cartCheckoutBtn = document.getElementById("cart-checkout-btn");

  const checkoutCartSummary = document.getElementById("checkout-cart-summary");
  const articlesTotalEl = document.getElementById("articles-total");

  const openCartDrawer = () => {
    if (!cartDrawer || !cartBackdrop) return;
    cartDrawer.hidden = false;
    cartBackdrop.hidden = false;
  };

  const closeCartDrawer = () => {
    if (!cartDrawer || !cartBackdrop) return;
    cartDrawer.hidden = true;
    cartBackdrop.hidden = true;
  };

  if (openCartBtn) openCartBtn.addEventListener("click", openCartDrawer);
  if (closeCartBtn) closeCartBtn.addEventListener("click", closeCartDrawer);
  if (cartBackdrop) cartBackdrop.addEventListener("click", closeCartDrawer);

  const renderAllCartViews = () => {
    const cart = getCart();
    const total = getCartTotal(cart);
    const totalCount = getCartCount(cart);

    if (cartCountBadge) {
      cartCountBadge.textContent = String(totalCount);
    }

    if (cartItemsContainer && cartDrawerTotal) {
      cartItemsContainer.innerHTML = "";
      if (cart.length === 0) {
        cartItemsContainer.innerHTML = '<p class="cart-empty-msg">Tu carrito está vacío. Agrega productos desde el catálogo.</p>';
        if (cartCheckoutBtn) cartCheckoutBtn.classList.add("is-disabled");
      } else {
        if (cartCheckoutBtn) cartCheckoutBtn.classList.remove("is-disabled");
        cart.forEach((item, index) => {
          const row = document.createElement("div");
          row.className = "cart-item-card";
          row.innerHTML = `
            <div class="cart-item-info">
              <strong>${item.name}</strong>
              <small>$${formatMXN(item.price)} MXN c/u</small>
            </div>
            <div class="cart-item-controls">
              <button type="button" class="cart-qty-btn" data-action="dec" data-idx="${index}">−</button>
              <span><strong>${item.qty}</strong></span>
              <button type="button" class="cart-qty-btn" data-action="inc" data-idx="${index}">+</button>
              <button type="button" class="cart-remove-btn" data-action="remove" data-idx="${index}">Quitar</button>
            </div>
          `;
          cartItemsContainer.appendChild(row);
        });
      }
      cartDrawerTotal.textContent = `$${formatMXN(total)} MXN`;
    }

    if (checkoutCartSummary) {
      checkoutCartSummary.innerHTML = "";
      if (cart.length === 0) {
        checkoutCartSummary.innerHTML = `
          <div style="padding: 0.75rem; text-align: center; font-size: 0.88rem; color: #555;">
            No tienes artículos en tu carrito. <a href="productos.html" style="color: #111; font-weight: 600;">Ir al catálogo →</a>
          </div>
        `;
      } else {
        cart.forEach((item, index) => {
          const itemDiv = document.createElement("div");
          itemDiv.className = "article-option";
          itemDiv.style.backgroundColor = "#FFFFFF";
          itemDiv.style.borderColor = "#111111";
          itemDiv.innerHTML = `
            <span class="article-info">
              <strong>${item.name} (x${item.qty})</strong>
              <small>${item.platform || "Pixel Games"}</small>
            </span>
            <span class="article-price">$${formatMXN(item.price * item.qty)}</span>
            <button type="button" data-action="remove" data-idx="${index}"
              style="background:none; border:none; color:#C83232; font-size:0.78rem; font-weight:700; cursor:pointer; margin-left:0.5rem;">
              ✕ Quitar
            </button>
          `;
          checkoutCartSummary.appendChild(itemDiv);
        });
      }
    }

    if (articlesTotalEl) {
      articlesTotalEl.innerHTML = `Total a pagar: <strong>$${formatMXN(total)} MXN</strong>`;
    }
  };

  const handleCartAction = (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const action = btn.dataset.action;
    const idx = Number(btn.dataset.idx);
    const cart = getCart();
    if (!cart[idx]) return;

    if (action === "inc") {
      const availableStock = findProductStock(cart[idx].name);
      if (availableStock !== null && cart[idx].qty >= availableStock) {
        alert(`Solo hay ${availableStock} unidades disponibles de "${cart[idx].name}".`);
        return;
      }
      cart[idx].qty += 1;
    } else if (action === "dec") {
      cart[idx].qty -= 1;
      if (cart[idx].qty <= 0) cart.splice(idx, 1);
    } else if (action === "remove") {
      cart.splice(idx, 1);
    }

    saveCart(cart);
    renderAllCartViews();
  };

  if (cartItemsContainer) cartItemsContainer.addEventListener("click", handleCartAction);
  if (checkoutCartSummary) checkoutCartSummary.addEventListener("click", handleCartAction);

  document.querySelectorAll(".btn-add-cart").forEach((btn) => {
    btn.addEventListener("click", () => {
      const name = btn.dataset.name;
      const price = Number(btn.dataset.price);
      const platform = btn.dataset.platform;
      const availableStock = findProductStock(name);

      if (availableStock !== null && availableStock <= 0) {
        alert("Este producto está agotado por el momento.");
        return;
      }

      const cart = getCart();
      const existing = cart.find((item) => item.name === name);
      if (existing) {
        if (availableStock !== null && existing.qty >= availableStock) {
          alert(`Ya agregaste el máximo disponible (${availableStock} unidades) de este producto.`);
          openCartDrawer();
          return;
        }
        existing.qty += 1;
      } else {
        cart.push({ name, price, platform, qty: 1 });
      }

      saveCart(cart);
      renderAllCartViews();
      openCartDrawer();
    });
  });

  renderAllCartViews();
  fetchLiveStockFromSupabase();

  /* ==========================================================================
     5. GENERADOR DE CÓDIGO DE BARRAS, 16 NÚMEROS Y TEMPORIZADOR OXXO (24 HRS)
     ========================================================================== */
  const oxxoBarcodeEl = document.getElementById("oxxo-barcode");
  const oxxoReferenceEl = document.getElementById("oxxo-reference");
  const timerEl = document.getElementById("oxxo-timer");
  let oxxoTimerInterval = null;
  let currentBarcodeWidths = [];

  const generateOxxoReference = () => {
    let reference = String(Math.floor(Math.random() * 9) + 1);
    for (let i = 1; i < 16; i++) {
      reference += Math.floor(Math.random() * 10);
    }
    return reference;
  };

  const renderOxxoBarcode = (reference) => {
    if (!oxxoBarcodeEl || !oxxoReferenceEl) return;
    oxxoReferenceEl.textContent = reference;

    oxxoBarcodeEl.innerHTML = "";
    currentBarcodeWidths = [];
    const widths = [2, 3, 5, 7];
    for (let i = 0; i < 56; i++) {
      const bar = document.createElement("span");
      bar.className = i % 2 === 0 ? "bar" : "space";
      const randomW = widths[Math.floor(Math.random() * widths.length)];
      currentBarcodeWidths.push({ isBar: i % 2 === 0, width: randomW });
      bar.style.width = `${randomW}px`;
      oxxoBarcodeEl.appendChild(bar);
    }
  };

  const startOxxoCountdown = () => {
    if (!timerEl) return;
    if (oxxoTimerInterval) clearInterval(oxxoTimerInterval);

    let segundosRestantes = 24 * 3600;

    const actualizarReloj = () => {
      if (segundosRestantes <= 0) {
        timerEl.textContent = "00:00:00";
        clearInterval(oxxoTimerInterval);
        return;
      }

      const horas = String(Math.floor(segundosRestantes / 3600)).padStart(2, "0");
      const minutos = String(Math.floor((segundosRestantes % 3600) / 60)).padStart(2, "0");
      const segundos = String(segundosRestantes % 60).padStart(2, "0");

      timerEl.textContent = `${horas}:${minutos}:${segundos}`;
      segundosRestantes--;
    };

    actualizarReloj();
    oxxoTimerInterval = setInterval(actualizarReloj, 1000);
  };

  /* ==========================================================================
     6. GENERADOR DE TICKET DESCARGABLE (PNG Y PDF) PARA AMBOS MÉTODOS
     ========================================================================== */
  let lastReceiptData = null;

  const downloadReceiptAsPNG = (data) => {
    if (!data) return;
    const canvas = document.createElement("canvas");
    const width = 620;
    const extraBarcodeHeight = data.isOxxo ? 110 : 0;
    const height = 560 + data.items.length * 32 + extraBarcodeHeight;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = "#111111";
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(18, 18, width - 36, height - 36);
    ctx.setLineDash([]);

    ctx.fillStyle = "#111111";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText("PIXEL GAMES", 42, 65);

    ctx.fillStyle = "#1D5B36";
    ctx.font = "bold 14px sans-serif";
    ctx.fillText(data.statusText, width - 235, 63);

    ctx.fillStyle = "#555555";
    ctx.font = "15px sans-serif";
    ctx.fillText("Comprobante Oficial de Compra", 42, 92);

    ctx.strokeStyle = "#DDDDDD";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(42, 112);
    ctx.lineTo(width - 42, 112);
    ctx.stroke();

    ctx.fillStyle = "#111111";
    ctx.font = "15px sans-serif";
    let y = 145;
    const metaLines = [
      `Folio de Orden: ${data.folio}`,
      `Fecha y Hora: ${data.date}`,
      `Cliente: ${data.client}`,
      `Correo: ${data.email}`,
      `Entrega: ${data.delivery}`,
      `Método de Pago: ${data.method}`,
    ];
    metaLines.forEach((line) => {
      ctx.fillText(line, 42, y);
      y += 28;
    });

    y += 12;
    ctx.font = "bold 15px sans-serif";
    ctx.fillText("Artículos adquiridos:", 42, y);
    y += 28;

    ctx.font = "14px sans-serif";
    data.items.forEach((item) => {
      ctx.fillText(`• ${item.name}`, 48, y);
      ctx.fillText(`$${item.price}`, width - 145, y);
      y += 30;
    });

    y += 14;
    if (data.isOxxo && currentBarcodeWidths.length > 0) {
      const totalBarWidth = currentBarcodeWidths.reduce((acc, b) => acc + b.width, 0);
      let startX = (width - totalBarWidth) / 2;
      ctx.fillStyle = "#000000";
      currentBarcodeWidths.forEach((b) => {
        if (b.isBar) {
          ctx.fillRect(startX, y - 10, b.width, 72);
        }
        startX += b.width;
      });
      y += 84;
      ctx.font = "bold 16px monospace";
      ctx.textAlign = "center";
      ctx.fillText(data.rawReference, width / 2, y);
      ctx.textAlign = "left";
      y += 20;
    } else {
      ctx.fillStyle = "#F4F4F4";
      ctx.fillRect(42, y - 20, width - 84, 42);
      ctx.fillStyle = "#111111";
      ctx.font = "bold 14px monospace";
      ctx.fillText(data.paymentDetailText, 58, y + 6);
      y += 30;
    }

    y += 28;
    ctx.strokeStyle = "#111111";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(42, y - 24);
    ctx.lineTo(width - 42, y - 24);
    ctx.stroke();

    ctx.font = "bold 20px sans-serif";
    ctx.fillText("TOTAL:", 42, y + 8);
    ctx.fillText(data.totalFormatted, width - 210, y + 8);

    ctx.fillStyle = "#666666";
    ctx.font = "13px sans-serif";
    ctx.fillText("Conserva este ticket para entrega o seguimiento en Pixel Games.", 42, height - 42);

    const link = document.createElement("a");
    link.download = `Ticket_PixelGames_${data.folio.replace("#", "")}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const showDownloadableReceipt = (data) => {
    const container = document.getElementById("receipt-container");
    if (!container) return;

    lastReceiptData = data;
    document.getElementById("receipt-status").textContent = data.statusText;
    document.getElementById("receipt-folio").textContent = data.folio;
    document.getElementById("receipt-date").textContent = data.date;
    document.getElementById("receipt-client").textContent = data.client;
    document.getElementById("receipt-email").textContent = data.email;
    document.getElementById("receipt-delivery").textContent = data.delivery;
    document.getElementById("receipt-method").textContent = data.method;

    if (!data.isOxxo) {
      document.getElementById("receipt-payment-detail").textContent = data.paymentDetailText;
    } else {
      const goConfirmBtn = document.getElementById("btn-go-confirm-oxxo");
      if (goConfirmBtn) {
        goConfirmBtn.href = `confirmar-pago.html?folio=${data.folio.replace("#", "")}`;
      }
    }

    document.getElementById("receipt-total").textContent = data.totalFormatted;

    const listEl = document.getElementById("receipt-items-list");
    listEl.innerHTML = "";
    data.items.forEach((item) => {
      const li = document.createElement("li");
      li.innerHTML = `<span>${item.name}</span><strong>$${item.price}</strong>`;
      listEl.appendChild(li);
    });

    container.style.display = "block";
  };

  const btnDownloadPng = document.getElementById("btn-download-png");
  if (btnDownloadPng) {
    btnDownloadPng.addEventListener("click", () => downloadReceiptAsPNG(lastReceiptData));
  }

  const btnPrintPdf = document.getElementById("btn-print-pdf");
  if (btnPrintPdf) {
    btnPrintPdf.addEventListener("click", () => window.print());
  }

  /* ==========================================================================
     7. VALIDACIÓN DE FORMULARIOS Y ENVÍO A BASE DE DATOS SQL (SUPABASE)
     ========================================================================== */
  const quoteForm = document.querySelector(".quote-form");

  if (quoteForm) {
    quoteForm.setAttribute("novalidate", "true");
    const submitBtn = quoteForm.querySelector('button[type="submit"]');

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
      carrito: {
        el: checkoutCartSummary,
        validate: () => {
          return getCart().length === 0 ? "Tu carrito está vacío. Agrega al menos un artículo desde el Catálogo." : "";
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

    Object.entries(fields).forEach(([key, { el, validate }]) => {
      if (!el || key === "carrito") return;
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
        formAlert.textContent = "Por favor verifica tu carrito y corrige los campos marcados en rojo.";
        formAlert.style.display = "block";
        if (firstInvalidField) firstInvalidField.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }

      const cart = getCart();
      const confirmedTotal = getCartTotal(cart);
      const clientName = fields.nombre.el.value.trim();
      const clientEmail = fields.correo.el.value.trim();
      const deliverySelect = fields.metodo_entrega.el;
      const deliveryText = deliverySelect.options[deliverySelect.selectedIndex].text;

      const expandedNames = [];
      cart.forEach((item) => {
        for (let i = 0; i < item.qty; i++) {
          expandedNames.push(item.name);
        }
      });
      const selectedItems = expandedNames.join(", ");

      const itemsDetailList = cart.map((item) => ({
        name: `${item.name} (x${item.qty})`,
        price: formatMXN(item.price * item.qty),
      }));

      const isOxxo = Boolean(oxxoReferenceEl);
      const generatedRef = isOxxo ? generateOxxoReference() : null;
      const rawCard = cardNumberInput ? cardNumberInput.value.replace(/\s+/g, "") : "";
      const last4Digits = !isOxxo && rawCard ? rawCard.slice(-4) : null;

      const payload = {
        cliente_nombre: clientName,
        correo: clientEmail,
        telefono: fields.telefono.el.value.replace(/\s+/g, ""),
        articulos: selectedItems,
        plataforma: fields.plataforma.el.value,
        metodo_entrega: deliverySelect.value,
        comentarios: fields.comentarios.el.value.trim(),
        metodo_pago: isOxxo ? "OXXO" : "Tarjeta",
        referencia_oxxo: generatedRef,
        ultimos_digitos_tarjeta: last4Digits,
        total: confirmedTotal,
      };

      const originalBtnText = submitBtn ? submitBtn.textContent : "";
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Guardando pedido...";
      }

      try {
        let response = await fetch(`${SUPABASE_URL}/rest/v1/ordenes`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: SUPABASE_ANON_KEY,
            Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
            Prefer: "return=representation",
          },
          body: JSON.stringify(payload),
        });

        let orderId = Math.floor(1000 + Math.random() * 9000);

        if (response.ok) {
          const insertedRows = await response.json();
          if (insertedRows && insertedRows[0] && insertedRows[0].id) {
            orderId = insertedRows[0].id;
          }
        } else {
          response = await fetch(`${SUPABASE_URL}/rest/v1/ordenes`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              apikey: SUPABASE_ANON_KEY,
              Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
              Prefer: "return=minimal",
            },
            body: JSON.stringify(payload),
          });
          if (!response.ok) throw new Error(`Error HTTP ${response.status}`);
        }

        const generatedFolio = `PG-${String(orderId).padStart(4, "0")}`;

        // Guardar el folio oficial en la columna folio de Supabase
        await fetch(`${SUPABASE_URL}/rest/v1/ordenes?id=eq.${orderId}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            apikey: SUPABASE_ANON_KEY,
            Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({ folio: generatedFolio }),
        });

        const nowStr = new Date().toLocaleString("es-MX", {
          dateStyle: "medium",
          timeStyle: "short",
        });

        formAlert.className = "form-alert form-alert--success";
        formAlert.textContent = isOxxo
          ? `¡Orden OXXO #${generatedFolio} generada para ${clientName}! Tu ticket con código de barras está listo abajo.`
          : `¡Pago con tarjeta aprobado (Folio #${generatedFolio}), ${clientName}! Tu comprobante está listo abajo.`;
        formAlert.style.display = "block";

        if (isOxxo) {
          renderOxxoBarcode(generatedRef);
          startOxxoCountdown();
        }

        showDownloadableReceipt({
          isOxxo: isOxxo,
          rawReference: generatedRef,
          statusText: isOxxo ? "PENDIENTE DE PAGO OXXO" : "PAGO APROBADO",
          folio: `#${generatedFolio}`,
          date: nowStr,
          client: clientName,
          email: clientEmail,
          delivery: deliveryText,
          method: isOxxo ? "Efectivo en Tiendas OXXO" : "Tarjeta Crédito / Débito",
          paymentDetailText: isOxxo
            ? `Referencia OXXO: ${generatedRef}`
            : `Tarjeta terminación: •••• •••• •••• ${last4Digits}`,
          items: itemsDetailList,
          totalFormatted: `$${formatMXN(confirmedTotal)} MXN`,
        });

        saveCart([]);
        renderAllCartViews();
        await fetchLiveStockFromSupabase();

        quoteForm.reset();
        Object.values(fields).forEach(({ el }) => {
          if (el) el.classList.remove("input-valid", "input-error");
        });

        const receiptEl = document.getElementById("receipt-container");
        if (receiptEl) receiptEl.scrollIntoView({ behavior: "smooth", block: "center" });
      } catch (error) {
        console.error("Error al guardar en Supabase:", error);
        formAlert.className = "form-alert form-alert--error";
        formAlert.textContent = "Hubo un problema al conectar con la base de datos. Revisa la consola (F12).";
        formAlert.style.display = "block";
        formAlert.scrollIntoView({ behavior: "smooth", block: "center" });
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = originalBtnText;
        }
      }
    });
  }
});