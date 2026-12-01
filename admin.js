const SUPABASE_URL = "https://dkkcvukaeufergiaqnef.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRra2N2dWthZXVmZXJnaWFxbmVmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU3MjY4MDgsImV4cCI6MjExMTMwMjgwOH0.6B8LNvNnPOmcxiA7l3BVAshefK4qVe2CJH_U5baL4zI";

const ADMIN_PASSWORD = "pixel2026";
const SESSION_KEY = "pixel_games_admin_auth";

document.addEventListener("DOMContentLoaded", () => {
  const loginScreen = document.getElementById("admin-login-screen");
  const dashboardScreen = document.getElementById("admin-dashboard");
  const loginForm = document.getElementById("admin-login-form");
  const loginPassInput = document.getElementById("admin-pass");
  const loginError = document.getElementById("login-error");
  const logoutBtn = document.getElementById("btn-logout");
  const refreshAllBtn = document.getElementById("btn-refresh-all");

  const proofsGrid = document.getElementById("proofs-grid");
  const inventoryTbody = document.getElementById("inventory-tbody");
  const ordersTbody = document.getElementById("orders-tbody");

  const kpiRevenue = document.getElementById("kpi-revenue");
  const kpiOrders = document.getElementById("kpi-orders");
  const kpiPending = document.getElementById("kpi-pending");
  const kpiStock = document.getElementById("kpi-stock");

  const lightbox = document.getElementById("img-lightbox");
  const lightboxImg = document.getElementById("img-lightbox-target");

  let allOrders = [];
  let allProducts = [];
  let currentOrderFilter = "todos";
  let isFetching = false;

  const formatMXN = (amount) =>
    Number(amount || 0).toLocaleString("es-MX", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const getHeaders = () => ({
    "Content-Type": "application/json",
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    "Cache-Control": "no-cache",
  });

  const fetchWithTimeout = async (url, options = {}, timeoutMs = 8000) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        ...options,
        cache: "no-store",
        signal: controller.signal,
      });
      return response;
    } finally {
      clearTimeout(timer);
    }
  };

  /* ==========================================================================
     1. CONTROL DE ACCESO (LOGIN / LOGOUT)
     ========================================================================== */
  const showDashboard = () => {
    loginScreen.hidden = true;
    dashboardScreen.hidden = false;
    logoutBtn.hidden = false;
    loadDashboardData(0);
  };

  const showLogin = () => {
    sessionStorage.removeItem(SESSION_KEY);
    allOrders = [];
    allProducts = [];
    isFetching = false;
    loginScreen.hidden = false;
    dashboardScreen.hidden = true;
    logoutBtn.hidden = true;
  };

  document.querySelectorAll(".main-nav a, .brand-logo").forEach((link) => {
    link.addEventListener("click", () => {
      sessionStorage.removeItem(SESSION_KEY);
    });
  });

  const verifyAuthAndLoad = () => {
    if (sessionStorage.getItem(SESSION_KEY) === "true") {
      showDashboard();
    } else {
      showLogin();
    }
  };

  verifyAuthAndLoad();

  window.addEventListener("pageshow", (event) => {
    if (event.persisted) {
      isFetching = false;
      verifyAuthAndLoad();
    }
  });

  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (loginPassInput.value === ADMIN_PASSWORD) {
      loginError.hidden = true;
      sessionStorage.setItem(SESSION_KEY, "true");
      loginForm.reset();
      showDashboard();
    } else {
      loginError.hidden = false;
    }
  });

  logoutBtn.addEventListener("click", showLogin);

  if (lightbox) {
    lightbox.addEventListener("click", () => {
      lightbox.hidden = true;
      lightboxImg.src = "";
    });
  }

  /* ==========================================================================
     2. CARGA DE DATOS DESDE SUPABASE
     ========================================================================== */
  const loadDashboardData = async (retryCount = 0) => {
    if (isFetching && retryCount === 0) return;
    isFetching = true;

    inventoryTbody.innerHTML = '<tr><td colspan="6" class="loading-cell">Cargando inventario desde Supabase...</td></tr>';
    ordersTbody.innerHTML = '<tr><td colspan="7" class="loading-cell">Cargando órdenes desde Supabase...</td></tr>';

    try {
      const [prodRes, ordRes] = await Promise.all([
        fetchWithTimeout(`${SUPABASE_URL}/rest/v1/productos?select=*&order=id.asc`, {
          headers: getHeaders(),
        }),
        fetchWithTimeout(`${SUPABASE_URL}/rest/v1/ordenes?select=*&order=id.desc`, {
          headers: getHeaders(),
        }),
      ]);

      if (!prodRes.ok) throw new Error(`Error en productos (${prodRes.status})`);
      if (!ordRes.ok) throw new Error(`Error en ordenes (${ordRes.status})`);

      allProducts = await prodRes.json();
      allOrders = await ordRes.json();

      updateKPIs();
      renderProofsSection();
      renderInventoryTable();
      renderOrdersTable();
    } catch (err) {
      console.error("Error cargando datos del panel:", err);
      if (retryCount < 1) {
        isFetching = false;
        return loadDashboardData(retryCount + 1);
      }
      inventoryTbody.innerHTML = `<tr><td colspan="6" class="loading-cell" style="color:#C83232; font-weight:600;">Error de conexión: ${err.message}</td></tr>`;
      ordersTbody.innerHTML = `<tr><td colspan="7" class="loading-cell" style="color:#C83232; font-weight:600;">Presiona "Actualizar Datos" arriba a la derecha para reintentar.</td></tr>`;
    } finally {
      isFetching = false;
    }
  };

  const updateKPIs = () => {
    const totalRevenue = allOrders.reduce((acc, o) => acc + Number(o.total || 0), 0);
    const pendingOxxo = allOrders.filter(
      (o) => o.metodo_pago === "OXXO" && o.estado !== "Pagado"
    ).length;
    const totalUnits = allProducts.reduce((acc, p) => acc + Number(p.stock || 0), 0);

    kpiRevenue.textContent = `$${formatMXN(totalRevenue)} MXN`;
    kpiOrders.textContent = String(allOrders.length);
    kpiPending.textContent = String(pendingOxxo);
    kpiStock.textContent = `${totalUnits} uds.`;
  };

  /* ==========================================================================
     3. SECCIÓN ESPECIAL DE COMPROBANTES OXXO RECIBIDOS
     ========================================================================== */
  const renderProofsSection = () => {
    if (!proofsGrid) return;
    const ordersWithProof = allOrders.filter((o) => Boolean(o.comprobante_img));

    if (ordersWithProof.length === 0) {
      proofsGrid.innerHTML = '<p style="color:#666; font-size:0.9rem;">Aún no hay comprobantes o capturas OXXO subidas por los clientes.</p>';
      return;
    }

    proofsGrid.innerHTML = "";
    ordersWithProof.forEach((order) => {
      const isPaid = order.estado === "Pagado";
      const card = document.createElement("article");
      card.className = "proof-card";
      card.innerHTML = `
        <img src="${order.comprobante_img}" alt="Comprobante #PG-${order.id}" class="proof-thumb" data-zoom-img="${order.id}">
        <div class="proof-body">
          <div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.35rem;">
              <strong>#PG-${String(order.id).padStart(4, "0")} — ${order.cliente_nombre}</strong>
              <span class="status-badge ${isPaid ? "status-paid" : "status-pending"}">
                ${isPaid ? "Aprobado" : "Por Validar"}
              </span>
            </div>
            <div>Ref OXXO: <code>${order.referencia_oxxo || "N/A"}</code></div>
            <div>Monto esperado: <strong>$${formatMXN(order.total)} MXN</strong></div>
          </div>
          <div class="proof-actions">
            <button type="button" class="action-btn" data-zoom-img="${order.id}">🔍 Ver Captura</button>
            ${
              !isPaid
                ? `<button type="button" class="action-btn action-btn--approve" data-approve-order="${order.id}">✓ Aprobar Pago</button>`
                : ""
            }
          </div>
        </div>
      `;
      proofsGrid.appendChild(card);
    });
  };

  if (proofsGrid) {
    proofsGrid.addEventListener("click", async (e) => {
      const zoomEl = e.target.closest("[data-zoom-img]");
      if (zoomEl) {
        const orderId = Number(zoomEl.dataset.zoomImg);
        const order = allOrders.find((o) => o.id === orderId);
        if (order && order.comprobante_img && lightbox && lightboxImg) {
          lightboxImg.src = order.comprobante_img;
          lightbox.hidden = false;
        }
        return;
      }

      const approveBtn = e.target.closest("[data-approve-order]");
      if (approveBtn) {
        const orderId = Number(approveBtn.dataset.approveOrder);
        approveBtn.disabled = true;
        approveBtn.textContent = "Aprobando...";
        try {
          const res = await fetchWithTimeout(`${SUPABASE_URL}/rest/v1/ordenes?id=eq.${orderId}`, {
            method: "PATCH",
            headers: getHeaders(),
            body: JSON.stringify({ estado: "Pagado", fecha_pago: new Date().toISOString() }),
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          await loadDashboardData(0);
        } catch (err) {
          console.error(err);
          alert("No se pudo aprobar el pago.");
        }
      }
    });
  }

  /* ==========================================================================
     4. RENDERIZADO Y EDICIÓN DE INVENTARIO
     ========================================================================== */
  const renderInventoryTable = () => {
    if (!allProducts.length) {
      inventoryTbody.innerHTML = '<tr><td colspan="6" class="loading-cell">No hay productos registrados.</td></tr>';
      return;
    }

    inventoryTbody.innerHTML = "";
    allProducts.forEach((prod) => {
      const tr = document.createElement("tr");
      const lowStockStyle = prod.stock <= 3 ? "color:#C83232; font-weight:700;" : "";

      tr.innerHTML = `
        <td>#${prod.id}</td>
        <td><strong>${prod.nombre}</strong></td>
        <td>${prod.categoria || "General"}</td>
        <td>$${formatMXN(prod.precio)}</td>
        <td>
          <input type="number" min="0" class="stock-input" id="stock-input-${prod.id}" value="${prod.stock}" style="${lowStockStyle}">
        </td>
        <td>
          <button type="button" class="action-btn action-btn--save" data-save-stock="${prod.id}">Guardar Stock</button>
        </td>
      `;
      inventoryTbody.appendChild(tr);
    });
  };

  inventoryTbody.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-save-stock]");
    if (!btn) return;

    const prodId = Number(btn.dataset.saveStock);
    const input = document.getElementById(`stock-input-${prodId}`);
    const newStock = Math.max(0, Number(input.value));

    const originalText = btn.textContent;
    btn.disabled = true;
    btn.textContent = "Guardando...";

    try {
      const res = await fetchWithTimeout(`${SUPABASE_URL}/rest/v1/productos?id=eq.${prodId}`, {
        method: "PATCH",
        headers: {
          ...getHeaders(),
          Prefer: "return=representation",
        },
        body: JSON.stringify({ stock: newStock }),
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await loadDashboardData(0);
    } catch (err) {
      console.error(err);
      alert("Error al actualizar el inventario en Supabase.");
    } finally {
      btn.disabled = false;
      btn.textContent = originalText;
    }
  });

  /* ==========================================================================
     5. RENDERIZADO Y ACCIONES DE ÓRDENES
     ========================================================================== */
  const renderOrdersTable = () => {
    const filtered =
      currentOrderFilter === "todos"
        ? allOrders
        : allOrders.filter((o) => o.metodo_pago === currentOrderFilter);

    if (!filtered.length) {
      ordersTbody.innerHTML = '<tr><td colspan="7" class="loading-cell">No hay órdenes en esta categoría.</td></tr>';
      return;
    }

    ordersTbody.innerHTML = "";
    filtered.forEach((order) => {
      const isPaid = order.metodo_pago === "Tarjeta" || order.estado === "Pagado";
      const hasProof = Boolean(order.comprobante_img);

      let statusBadge = '<span class="status-badge status-pending">Pendiente OXXO</span>';
      if (isPaid) {
        statusBadge = '<span class="status-badge status-paid">Pagado</span>';
      } else if (hasProof) {
        statusBadge = '<span class="status-badge status-pending" style="background:#E6F0FF; color:#0B4F9F;">📸 Captura Recibida</span>';
      }

      const refDetail =
        order.metodo_pago === "OXXO"
          ? `OXXO • Ref: <code>${order.referencia_oxxo || "N/A"}</code>`
          : `Tarjeta • •••• ${order.ultimos_digitos_tarjeta || "****"}`;

      const approveBtn = !isPaid
        ? `<button type="button" class="action-btn action-btn--approve" data-approve-order="${order.id}">✓ Marcar Pagado</button>`
        : "";

      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td><strong>#PG-${String(order.id).padStart(4, "0")}</strong></td>
        <td>
          <strong>${order.cliente_nombre}</strong><br>
          <small style="color:#666;">${order.correo} • ${order.telefono}</small>
        </td>
        <td style="max-width:260px;">${order.articulos}</td>
        <td>${refDetail}</td>
        <td><strong>$${formatMXN(order.total)}</strong></td>
        <td>${statusBadge}</td>
        <td>
          ${approveBtn}
          <button type="button" class="action-btn action-btn--delete" data-delete-order="${order.id}">Eliminar</button>
        </td>
      `;
      ordersTbody.appendChild(tr);
    });
  };

  ordersTbody.addEventListener("click", async (e) => {
    const approveBtn = e.target.closest("[data-approve-order]");
    if (approveBtn) {
      const orderId = Number(approveBtn.dataset.approveOrder);
      approveBtn.disabled = true;
      approveBtn.textContent = "Actualizando...";

      try {
        const res = await fetchWithTimeout(`${SUPABASE_URL}/rest/v1/ordenes?id=eq.${orderId}`, {
          method: "PATCH",
          headers: getHeaders(),
          body: JSON.stringify({ estado: "Pagado", fecha_pago: new Date().toISOString() }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        await loadDashboardData(0);
      } catch (err) {
        console.error(err);
        alert("No se pudo actualizar el estado de la orden.");
      }
      return;
    }

    const deleteBtn = e.target.closest("[data-delete-order]");
    if (deleteBtn) {
      const orderId = Number(deleteBtn.dataset.deleteOrder);
      if (!confirm(`¿Seguro que deseas eliminar la orden #PG-${String(orderId).padStart(4, "0")}?`)) {
        return;
      }

      try {
        const res = await fetchWithTimeout(`${SUPABASE_URL}/rest/v1/ordenes?id=eq.${orderId}`, {
          method: "DELETE",
          headers: getHeaders(),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        await loadDashboardData(0);
      } catch (err) {
        console.error(err);
        alert("No se pudo eliminar la orden.");
      }
    }
  });

  document.querySelectorAll("[data-order-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-order-filter]").forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      currentOrderFilter = btn.dataset.orderFilter;
      renderOrdersTable();
    });
  });

  if (refreshAllBtn) {
    refreshAllBtn.addEventListener("click", () => loadDashboardData(0));
  }
});