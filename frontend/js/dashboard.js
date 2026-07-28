/* =============================================
   La Preferida — Dashboard JS (Sprint 4)
   Lógica común de dashboards + role guard
   Mantiene toda la funcionalidad Sprint 1-3
   ============================================= */

const API_BASE = '/api';

// ── Session helpers ─────────────────────────────
function getSession() {
  const token = localStorage.getItem('lp_token');
  const user  = localStorage.getItem('lp_user');
  if (token && user) return { token, user: JSON.parse(user) };
  return null;
}

function clearSession() {
  localStorage.removeItem('lp_token');
  localStorage.removeItem('lp_user');
}

function getRoleRoute(rol_id) {
  const routes = { 1: '/dashboard-admin.html', 2: '/dashboard-empleado.html', 3: '/dashboard-cliente.html' };
  return routes[rol_id] || '/dashboard-cliente.html';
}

// ── API helpers ──────────────────────────────────
async function apiGet(endpoint) {
  const s = getSession();
  const r = await fetch(`${API_BASE}${endpoint}`, {
    headers: { 'Authorization': `Bearer ${s?.token}`, 'Content-Type': 'application/json' }
  });
  return r.json();
}

async function apiPost(endpoint, body) {
  const s = getSession();
  const r = await fetch(`${API_BASE}${endpoint}`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${s?.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  return r.json();
}

async function apiPut(endpoint, body) {
  const s = getSession();
  const r = await fetch(`${API_BASE}${endpoint}`, {
    method: 'PUT',
    headers: { 'Authorization': `Bearer ${s?.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  return r.json();
}

async function apiDelete(endpoint) {
  const s = getSession();
  const r = await fetch(`${API_BASE}${endpoint}`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${s?.token}` }
  });
  return r.json();
}

// ── Toast Notifications ─────────────────────────
function showToast(message, type = 'success') {
  let container = document.getElementById('toastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const icons = { success: '<i class="fa-solid fa-circle-check"></i>', error: '<i class="fa-solid fa-circle-xmark"></i>', warning: '<i class="fa-solid fa-triangle-exclamation"></i>', info: '<i class="fa-solid fa-circle-info"></i>' };
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<span>${icons[type] || icons.info}</span><span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(40px)';
    toast.style.transition = '0.35s ease';
    setTimeout(() => toast.remove(), 350);
  }, 3200);
}

// ── SweetAlert2 helpers ─────────────────────────
function swalSuccess(title, text) {
  if (window.Swal) {
    Swal.fire({ icon: 'success', title, text, confirmButtonColor: '#7B4F2E', confirmButtonText: 'Aceptar', timer: 2500, timerProgressBar: true });
  } else { showToast(title, 'success'); }
}

function swalError(title, text) {
  if (window.Swal) {
    Swal.fire({ icon: 'error', title, text, confirmButtonColor: '#7B4F2E', confirmButtonText: 'Entendido' });
  } else { showToast(title, 'error'); }
}

async function swalConfirm(title, text, confirmText = 'Sí, eliminar') {
  if (window.Swal) {
    const result = await Swal.fire({
      icon: 'warning',
      title,
      text,
      showCancelButton: true,
      confirmButtonColor: '#C0392B',
      cancelButtonColor: '#9A8272',
      confirmButtonText: confirmText,
      cancelButtonText: 'Cancelar'
    });
    return result.isConfirmed;
  }
  return confirm(text);
}

// ── Role Guard ──────────────────────────────────
function requireAuth(allowedRoles) {
  const session = getSession();
  if (!session) { window.location.href = '/login.html'; return null; }
  if (allowedRoles && !allowedRoles.includes(session.user.rol_id)) {
    window.location.href = getRoleRoute(session.user.rol_id);
    return null;
  }
  return session;
}

// ── Sidebar helpers ─────────────────────────────
function initSidebar(user) {
  const sidebarName   = document.getElementById('sidebarUserName');
  const sidebarRole   = document.getElementById('sidebarUserRole');
  const sidebarAvatar = document.getElementById('sidebarAvatar');

  if (sidebarName)   sidebarName.textContent   = `${user.nombre} ${user.apellido}`;
  if (sidebarRole)   sidebarRole.textContent   = user.nombre_rol;
  if (sidebarAvatar) sidebarAvatar.textContent = user.nombre.charAt(0).toUpperCase();

  // Logout
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      const confirmed = await swalConfirm('¿Cerrar sesión?', '¿Estás seguro de que deseas salir?', 'Sí, salir');
      if (confirmed) { clearSession(); window.location.href = '/'; }
    });
  }

  // Sidebar toggle (mobile)
  const toggleBtn = document.getElementById('sidebarToggle');
  const sidebar   = document.getElementById('sidebar');
  const overlay   = document.getElementById('sidebarOverlay');

  if (toggleBtn && sidebar) {
    toggleBtn.addEventListener('click', () => {
      sidebar.classList.toggle('open');
      overlay?.classList.toggle('active');
    });
  }
  if (overlay) {
    overlay.addEventListener('click', () => {
      sidebar?.classList.remove('open');
      overlay.classList.remove('active');
    });
  }

  // Active sidebar link
  document.querySelectorAll('.sidebar-link[data-page]').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const page = link.dataset.page;
      document.querySelectorAll('.sidebar-link').forEach(l => l.classList.remove('active'));
      link.classList.add('active');
      showDashboardSection(page);
    });
  });
}

function showDashboardSection(sectionId) {
  document.querySelectorAll('.dashboard-section').forEach(s => s.style.display = 'none');
  const target = document.getElementById(`section-${sectionId}`);
  if (target) { target.style.display = 'block'; target.style.animation = 'fadeInUp 0.3s ease'; }
}

// ══════════════════════════════════════════════
//  DASHBOARD ADMINISTRADOR (Sprint 1-3 intacto)
// ══════════════════════════════════════════════
async function initAdminDashboard() {
  const session = requireAuth([1]);
  if (!session) return;

  initSidebar(session.user);

  const topbarName = document.getElementById('topbarUserName');
  if (topbarName) topbarName.textContent = `${session.user.nombre} ${session.user.apellido}`;

  const topbarAvatar = document.querySelector('.topbar-avatar');
  if (topbarAvatar) topbarAvatar.textContent = session.user.nombre.charAt(0).toUpperCase();

  await loadAdminStats();
  await loadUsersTable();

  // Sprint 4: cargar dashboard real
  await loadDashboardStats();
  await loadDashboardCharts();
  await loadProductosAdmin();
  await loadPedidosAdmin();
  initReportesAdmin();

  showDashboardSection('overview');

  // Sprint 4: Socket.IO
  if (window.lpSocket) {
    window.lpSocket.initSocket(session.user);
    window.lpSocket.initNotifPanel();
  }

  // Exponer para window
  window._loadAdminStats    = loadAdminStats;
  window._loadUsersTable    = loadUsersTable;
  window._loadDashboardStats= loadDashboardStats;
  window._loadDashboardCharts = loadDashboardCharts;
  window._loadPedidosTable  = loadPedidosAdmin;
}

async function loadAdminStats() {
  try {
    const data = await apiGet('/users/stats');
    if (!data.success) return;

    const { stats, ultimosUsuarios } = data;
    const elems = {
      'statTotal':     stats.totalUsuarios,
      'statAdmins':    stats.totalAdmins,
      'statEmpleados': stats.totalEmpleados,
      'statClientes':  stats.totalClientes
    };
    Object.entries(elems).forEach(([id, val]) => {
      const el = document.getElementById(id);
      if (el) animateNumber(el, val);
    });

    const tbody = document.getElementById('lastUsersBody');
    if (tbody && ultimosUsuarios) {
      tbody.innerHTML = ultimosUsuarios.map(u => `
        <tr>
          <td>
            <div style="display:flex;align-items:center;gap:0.6rem">
              <div style="width:30px;height:30px;border-radius:50%;background:linear-gradient(135deg,#7B4F2E,#C49A4A);display:flex;align-items:center;justify-content:center;color:white;font-weight:700;font-size:0.75rem;flex-shrink:0">
                ${u.nombre.charAt(0)}
              </div>
              <strong>${u.nombre} ${u.apellido}</strong>
            </div>
          </td>
          <td style="color:var(--color-gray-500);font-size:0.85rem">${u.email}</td>
          <td><span class="badge badge-${u.nombre_rol.toLowerCase()}"><i class="fa-solid fa-tag"></i> ${u.nombre_rol}</span></td>
          <td style="font-size:0.82rem;color:var(--color-gray-500)">${new Date(u.fecha_creacion).toLocaleDateString('es-ES')}</td>
        </tr>
      `).join('');
    }
  } catch (err) { console.error('Error cargando stats:', err); }
}

async function loadUsersTable() {
  try {
    const data = await apiGet('/users');
    if (!data.success) return;

    const tbody = document.getElementById('usersTableBody');
    if (!tbody) return;

    tbody.innerHTML = data.users.map(u => `
      <tr id="user-row-${u.id}">
        <td><span style="font-weight:700;color:var(--color-gray-500);font-size:0.8rem">#${u.id}</span></td>
        <td>
          <div style="display:flex;align-items:center;gap:0.6rem">
            <div style="width:34px;height:34px;border-radius:50%;background:linear-gradient(135deg,#7B4F2E,#C49A4A);display:flex;align-items:center;justify-content:center;color:white;font-weight:700;font-size:0.8rem;flex-shrink:0">
              ${u.nombre.charAt(0)}
            </div>
            <div>
              <div style="font-weight:600;font-size:0.875rem">${u.nombre} ${u.apellido}</div>
              <div style="font-size:0.75rem;color:var(--color-gray-500)">${u.email}</div>
            </div>
          </div>
        </td>
        <td style="font-size:0.85rem;color:var(--color-gray-500)">${u.telefono || '<span style="color:var(--color-gray-300)">—</span>'}</td>
        <td><span class="badge badge-${u.nombre_rol.toLowerCase()}"><i class="fa-solid fa-tag"></i> ${u.nombre_rol}</span></td>
        <td style="font-size:0.82rem;color:var(--color-gray-500)">${new Date(u.fecha_creacion).toLocaleDateString('es-ES')}</td>
        <td>
          <div class="action-btns" style="display:flex;gap:0.35rem;align-items:center">
            <select id="rol-${u.id}" class="role-select" title="Cambiar rol">
              <option value="1" ${u.rol_id===1?'selected':''}>Admin</option>
              <option value="2" ${u.rol_id===2?'selected':''}>Empleado</option>
              <option value="3" ${u.rol_id===3?'selected':''}>Cliente</option>
            </select>
            <button class="btn btn-warning btn-sm btn-icon" onclick="changeUserRole(${u.id})" title="Guardar rol">
              <i class="fa-solid fa-floppy-disk"></i>
            </button>
            <button class="btn btn-danger btn-sm btn-icon" onclick="deleteUser(${u.id}, '${u.nombre}')" title="Eliminar usuario">
              <i class="fa-solid fa-trash"></i>
            </button>
          </div>
        </td>
      </tr>
    `).join('');
  } catch (err) { console.error('Error cargando usuarios:', err); }
}

async function changeUserRole(userId) {
  const select = document.getElementById(`rol-${userId}`);
  if (!select) return;

  const rol_id = parseInt(select.value);
  const data = await apiPut(`/users/${userId}/rol`, { rol_id });

  if (data.success) {
    swalSuccess('¡Rol actualizado!', 'El rol del usuario fue cambiado correctamente.');
    loadAdminStats();
    loadUsersTable();
  } else {
    swalError('Error al actualizar', data.message || 'No se pudo cambiar el rol.');
  }
}

async function deleteUser(userId, nombre) {
  const confirmed = await swalConfirm(
    `¿Eliminar a ${nombre}?`,
    'Esta acción no se puede deshacer. El usuario perderá acceso al sistema.',
    '<i class="fa-solid fa-trash"></i> Sí, eliminar'
  );
  if (!confirmed) return;

  const data = await apiDelete(`/users/${userId}`);
  if (data.success) {
    swalSuccess('Usuario eliminado', `${nombre} fue eliminado correctamente.`);
    loadAdminStats();
    loadUsersTable();
  } else {
    swalError('Error al eliminar', data.message || 'No se pudo eliminar el usuario.');
  }
}

// ══════════════════════════════════════════════
//  DASHBOARD STATS SPRINT 4
// ══════════════════════════════════════════════
let chartsInstances = {};

async function loadDashboardStats() {
  try {
    const data = await apiGet('/dashboard/stats');
    if (!data.success) return;
    const { stats, productosBajoStock, ultimosPedidos } = data;

    // KPI Cards
    const ids = {
      'kpiProductos':   stats.totalProductos,
      'kpiClientes':    stats.totalClientes,
      'kpiEmpleados':   stats.totalEmpleados,
      'kpiPedidos':     stats.totalPedidos,
      'kpiPendientes':  stats.pedidosPendientes,
      'kpiPrep':        stats.pedidosPrep,
      'kpiEntregados':  stats.pedidosEntregados,
      'kpiBajoStock':   stats.stockBajoCount,
      'kpiVentasHoy':   `$${stats.ventasHoy}`,
      'kpiVentasMes':   `$${stats.ventasMes}`,
      'kpiIngresos':    `$${stats.ventasTotal}`,
    };
    Object.entries(ids).forEach(([id, val]) => {
      const el = document.getElementById(id);
      if (!el) return;
      if (typeof val === 'number') { animateNumber(el, val); }
      else { el.textContent = val; }
    });

    // Tabla de pedidos recientes en overview
    const tbody = document.getElementById('ultimosPedidosBody');
    if (tbody && ultimosPedidos) {
      tbody.innerHTML = ultimosPedidos.length === 0
        ? '<tr><td colspan="5" style="text-align:center;padding:2rem;color:var(--color-gray-400)">Sin pedidos aún</td></tr>'
        : ultimosPedidos.map(p => `
          <tr>
            <td><strong>#${p.id}</strong></td>
            <td>${p.cliente ? `${p.cliente.nombre} ${p.cliente.apellido}` : '—'}</td>
            <td>$${parseFloat(p.total).toFixed(2)}</td>
            <td>${getEstadoBadgeHtml(p.estado)}</td>
            <td style="font-size:0.8rem;color:var(--color-gray-500)">${new Date(p.fecha_pedido).toLocaleDateString('es-ES')}</td>
          </tr>`).join('');
    }

    // Productos bajo stock
    const bajoStockBody = document.getElementById('bajoStockBody');
    if (bajoStockBody && productosBajoStock) {
      bajoStockBody.innerHTML = productosBajoStock.length === 0
        ? '<tr><td colspan="3" style="text-align:center;padding:1rem;color:var(--color-gray-400)">✅ Todo en orden</td></tr>'
        : productosBajoStock.map(p => `
          <tr>
            <td>${p.nombre}</td>
            <td>${p.categoria || '—'}</td>
            <td>${p.stock === 0 ? '<span class="badge" style="background:rgba(231,76,60,0.12);color:#E74C3C">Sin stock</span>' : `<span class="badge" style="background:rgba(230,126,34,0.12);color:#E67E22">${p.stock} ud.</span>`}</td>
          </tr>`).join('');
    }
  } catch (err) { console.error('Error cargando dashboard stats:', err); }
}

async function loadDashboardCharts() {
  try {
    const data = await apiGet('/dashboard/charts');
    if (!data.success) return;
    const { ventasDiarias, ventasMensuales, productosMasVendidos, pedidosPorEstado } = data.charts;

    // Destruir charts anteriores si existen
    Object.values(chartsInstances).forEach(c => c && c.destroy && c.destroy());
    chartsInstances = {};

    // Chart 1: Ventas por día (últimos 7 días)
    const ctxDia = document.getElementById('chartVentasDia');
    if (ctxDia) {
      chartsInstances.dia = new Chart(ctxDia, {
        type: 'bar',
        data: {
          labels: ventasDiarias.map(v => {
            const d = new Date(v.fecha + 'T12:00:00');
            return d.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric' });
          }),
          datasets: [{
            label: 'Ventas ($)',
            data: ventasDiarias.map(v => v.total),
            backgroundColor: 'rgba(123,79,46,0.75)',
            borderColor: '#7B4F2E',
            borderWidth: 2,
            borderRadius: 6,
          }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { callback: v => `$${v}` } } } }
      });
    }

    // Chart 2: Ventas por mes (últimos 12 meses)
    const ctxMes = document.getElementById('chartVentasMes');
    if (ctxMes) {
      const meses = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
      chartsInstances.mes = new Chart(ctxMes, {
        type: 'line',
        data: {
          labels: ventasMensuales.map(v => {
            const [y, m] = v.mes.split('-');
            return `${meses[parseInt(m) - 1]} ${y}`;
          }),
          datasets: [{
            label: 'Ingresos ($)',
            data: ventasMensuales.map(v => v.total),
            borderColor: '#C49A4A',
            backgroundColor: 'rgba(196,154,74,0.15)',
            fill: true,
            tension: 0.4,
            pointBackgroundColor: '#C49A4A',
            pointRadius: 4,
          }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { callback: v => `$${v}` } } } }
      });
    }

    // Chart 3: Productos más vendidos (Doughnut)
    const ctxProd = document.getElementById('chartProductos');
    if (ctxProd && productosMasVendidos.length > 0) {
      const colors = ['#7B4F2E','#C49A4A','#2E7D52','#1A6FA8','#8E44AD','#E67E22','#E74C3C','#16A085'];
      chartsInstances.prod = new Chart(ctxProd, {
        type: 'doughnut',
        data: {
          labels: productosMasVendidos.map(p => p.nombre),
          datasets: [{ data: productosMasVendidos.map(p => p.total_vendido), backgroundColor: colors, borderWidth: 0 }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { font: { size: 11 }, padding: 10 } } } }
      });
    }

    // Chart 4: Pedidos por estado (Pie)
    const ctxEstados = document.getElementById('chartEstados');
    if (ctxEstados && pedidosPorEstado.length > 0) {
      const estadoColors = { pendiente: '#3498DB', aceptado: '#C49A4A', en_preparacion: '#E67E22', listo: '#2ECC71', entregado: '#27AE60', cancelado: '#E74C3C' };
      const estadoLabels = { pendiente: 'Pendiente', aceptado: 'Aceptado', en_preparacion: 'En prep.', listo: 'Listo', entregado: 'Entregado', cancelado: 'Cancelado' };
      chartsInstances.estados = new Chart(ctxEstados, {
        type: 'pie',
        data: {
          labels: pedidosPorEstado.map(p => estadoLabels[p.estado] || p.estado),
          datasets: [{ data: pedidosPorEstado.map(p => parseInt(p.cantidad)), backgroundColor: pedidosPorEstado.map(p => estadoColors[p.estado] || '#AAA'), borderWidth: 0 }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { font: { size: 11 }, padding: 10 } } } }
      });
    }

  } catch (err) { console.error('Error cargando charts:', err); }
}

// ══════════════════════════════════════════════
//  GESTIÓN DE PRODUCTOS (Admin Sprint 4)
// ══════════════════════════════════════════════
let allProductos = [];

async function loadProductosAdmin() {
  try {
    const data = await apiGet('/productos/all');
    if (!data.success) return;
    allProductos = data.productos;
    renderProductosTable(allProductos);
  } catch (err) { console.error('Error cargando productos:', err); }
}

function renderProductosTable(productos) {
  const tbody = document.getElementById('productosTableBody');
  if (!tbody) return;
  if (!productos.length) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:2rem;color:var(--color-gray-400)">Sin productos</td></tr>';
    return;
  }
  tbody.innerHTML = productos.map(p => `
    <tr id="prod-row-${p.id}">
      <td><span style="font-weight:700;color:var(--color-gray-400);font-size:0.8rem">#${p.id}</span></td>
      <td>
        <div style="font-weight:600;font-size:0.875rem">${p.nombre}</div>
        <div style="font-size:0.75rem;color:var(--color-gray-500)">${p.descripcion ? p.descripcion.substring(0, 50) + '...' : '—'}</div>
      </td>
      <td style="font-size:0.85rem">${p.categoria || '—'}</td>
      <td style="font-weight:700;color:var(--color-primary)">$${parseFloat(p.precio).toFixed(2)}</td>
      <td>${getStockBadge(p.stock)}</td>
      <td>${p.activo ? '<span class="badge" style="background:rgba(46,125,82,0.12);color:#2E7D52">Activo</span>' : '<span class="badge" style="background:rgba(231,76,60,0.12);color:#E74C3C">Inactivo</span>'}</td>
      <td>
        <div style="display:flex;gap:0.35rem">
          <button class="btn btn-warning btn-sm btn-icon" onclick="editProducto(${p.id})" title="Editar"><i class="fa-solid fa-pen"></i></button>
          <button class="btn btn-danger btn-sm btn-icon" onclick="deleteProducto(${p.id},'${p.nombre}')" title="Desactivar"><i class="fa-solid fa-ban"></i></button>
        </div>
      </td>
    </tr>
  `).join('');
}

function getStockBadge(stock) {
  if (stock === 0) return `<span class="badge" style="background:rgba(231,76,60,0.12);color:#E74C3C"><i class="fa-solid fa-ban"></i> Sin stock</span>`;
  if (stock <= 5) return `<span class="badge" style="background:rgba(230,126,34,0.12);color:#E67E22"><i class="fa-solid fa-triangle-exclamation"></i> ${stock} ud.</span>`;
  return `<span class="badge" style="background:rgba(46,125,82,0.12);color:#2E7D52"><i class="fa-solid fa-check"></i> ${stock} ud.</span>`;
}

async function showCrearProductoModal() {
  if (!window.Swal) return;
  const { value: formValues } = await Swal.fire({
    title: '<i class="fa-solid fa-plus"></i> Nuevo Producto',
    html: `
      <div style="display:grid;gap:0.75rem;text-align:left">
        <div><label style="font-size:0.8rem;font-weight:600;color:#555">Nombre *</label><input id="swal-nombre" class="swal2-input" placeholder="Nombre del producto" style="margin:0.25rem 0 0"></div>
        <div><label style="font-size:0.8rem;font-weight:600;color:#555">Descripción</label><textarea id="swal-desc" class="swal2-textarea" placeholder="Descripción..." style="margin:0.25rem 0 0;height:80px"></textarea></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.75rem">
          <div><label style="font-size:0.8rem;font-weight:600;color:#555">Precio ($) *</label><input id="swal-precio" class="swal2-input" type="number" step="0.01" min="0" placeholder="0.00" style="margin:0.25rem 0 0"></div>
          <div><label style="font-size:0.8rem;font-weight:600;color:#555">Stock</label><input id="swal-stock" class="swal2-input" type="number" min="0" placeholder="0" style="margin:0.25rem 0 0"></div>
        </div>
        <div><label style="font-size:0.8rem;font-weight:600;color:#555">Categoría</label>
          <select id="swal-cat" class="swal2-input" style="margin:0.25rem 0 0">
            <option value="general">General</option>
            <option value="pan-dulce">Pan Dulce</option>
            <option value="pan-salado">Pan Salado</option>
            <option value="artesanal">Artesanal</option>
            <option value="reposteria">Repostería</option>
          </select>
        </div>
      </div>`,
    confirmButtonText: 'Crear producto',
    confirmButtonColor: '#7B4F2E',
    cancelButtonText: 'Cancelar',
    showCancelButton: true,
    preConfirm: () => {
      const nombre = document.getElementById('swal-nombre').value.trim();
      const precio = parseFloat(document.getElementById('swal-precio').value);
      if (!nombre || isNaN(precio)) { Swal.showValidationMessage('Nombre y precio son obligatorios'); return false; }
      return {
        nombre,
        descripcion: document.getElementById('swal-desc').value.trim(),
        precio,
        stock: parseInt(document.getElementById('swal-stock').value) || 0,
        categoria: document.getElementById('swal-cat').value
      };
    }
  });
  if (!formValues) return;
  const data = await apiPost('/productos', formValues);
  if (data.success) { swalSuccess('¡Producto creado!', data.message); loadProductosAdmin(); loadDashboardStats(); }
  else swalError('Error', data.message);
}

async function editProducto(id) {
  const p = allProductos.find(x => x.id === id);
  if (!p) return;
  const { value: formValues } = await Swal.fire({
    title: `<i class="fa-solid fa-pen"></i> Editar: ${p.nombre}`,
    html: `
      <div style="display:grid;gap:0.75rem;text-align:left">
        <div><label style="font-size:0.8rem;font-weight:600;color:#555">Nombre *</label><input id="swal-nombre" class="swal2-input" value="${p.nombre}" style="margin:0.25rem 0 0"></div>
        <div><label style="font-size:0.8rem;font-weight:600;color:#555">Descripción</label><textarea id="swal-desc" class="swal2-textarea" style="margin:0.25rem 0 0;height:80px">${p.descripcion || ''}</textarea></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.75rem">
          <div><label style="font-size:0.8rem;font-weight:600;color:#555">Precio ($)</label><input id="swal-precio" class="swal2-input" type="number" step="0.01" value="${p.precio}" style="margin:0.25rem 0 0"></div>
          <div><label style="font-size:0.8rem;font-weight:600;color:#555">Stock</label><input id="swal-stock" class="swal2-input" type="number" value="${p.stock}" style="margin:0.25rem 0 0"></div>
        </div>
        <div><label style="font-size:0.8rem;font-weight:600;color:#555">Categoría</label>
          <select id="swal-cat" class="swal2-input" style="margin:0.25rem 0 0">
            <option value="general" ${p.categoria==='general'?'selected':''}>General</option>
            <option value="pan-dulce" ${p.categoria==='pan-dulce'?'selected':''}>Pan Dulce</option>
            <option value="pan-salado" ${p.categoria==='pan-salado'?'selected':''}>Pan Salado</option>
            <option value="artesanal" ${p.categoria==='artesanal'?'selected':''}>Artesanal</option>
            <option value="reposteria" ${p.categoria==='reposteria'?'selected':''}>Repostería</option>
          </select>
        </div>
      </div>`,
    confirmButtonText: 'Guardar cambios',
    confirmButtonColor: '#7B4F2E',
    showCancelButton: true, cancelButtonText: 'Cancelar',
    preConfirm: () => ({
      nombre: document.getElementById('swal-nombre').value.trim(),
      descripcion: document.getElementById('swal-desc').value.trim(),
      precio: parseFloat(document.getElementById('swal-precio').value),
      stock: parseInt(document.getElementById('swal-stock').value) || 0,
      categoria: document.getElementById('swal-cat').value,
      activo: true
    })
  });
  if (!formValues) return;
  const data = await apiPut(`/productos/${id}`, formValues);
  if (data.success) { swalSuccess('¡Actualizado!', 'Producto actualizado correctamente.'); loadProductosAdmin(); loadDashboardStats(); }
  else swalError('Error', data.message);
}

async function deleteProducto(id, nombre) {
  const ok = await swalConfirm(`¿Desactivar ${nombre}?`, 'El producto ya no aparecerá en el catálogo.', 'Sí, desactivar');
  if (!ok) return;
  const data = await apiDelete(`/productos/${id}`);
  if (data.success) { swalSuccess('Desactivado', data.message); loadProductosAdmin(); loadDashboardStats(); }
  else swalError('Error', data.message);
}

// ══════════════════════════════════════════════
//  GESTIÓN DE PEDIDOS (Admin Sprint 4)
// ══════════════════════════════════════════════
let allPedidos = [];

async function loadPedidosAdmin(filtroEstado = '', fechaDesde = '', fechaHasta = '') {
  try {
    let url = '/pedidos?';
    if (filtroEstado) url += `estado=${filtroEstado}&`;
    if (fechaDesde)   url += `fecha_desde=${fechaDesde}&`;
    if (fechaHasta)   url += `fecha_hasta=${fechaHasta}&`;

    const data = await apiGet(url);
    if (!data.success) return;
    allPedidos = data.pedidos;
    renderPedidosTable(allPedidos);
  } catch (err) { console.error('Error cargando pedidos:', err); }
}

function renderPedidosTable(pedidos) {
  const tbody = document.getElementById('pedidosTableBody');
  if (!tbody) return;
  if (!pedidos.length) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:2rem;color:var(--color-gray-400)">Sin pedidos que mostrar</td></tr>';
    return;
  }
  tbody.innerHTML = pedidos.map(p => `
    <tr id="pedido-row-${p.id}" data-pedido-id="${p.id}">
      <td><strong>#${p.id}</strong></td>
      <td>${p.cliente ? `<div style="font-weight:600">${p.cliente.nombre} ${p.cliente.apellido}</div><div style="font-size:0.75rem;color:var(--color-gray-500)">${p.cliente.email}</div>` : '—'}</td>
      <td>
        <ul style="margin:0;padding:0;list-style:none;font-size:0.8rem">
          ${(p.detalles || []).slice(0,3).map(d => `<li>${d.producto?.nombre || '—'} ×${d.cantidad}</li>`).join('')}
          ${p.detalles?.length > 3 ? `<li style="color:var(--color-gray-400)">+${p.detalles.length - 3} más</li>` : ''}
        </ul>
      </td>
      <td style="font-weight:700;color:var(--color-primary)">$${parseFloat(p.total).toFixed(2)}</td>
      <td class="pedido-estado-badge">${getEstadoBadgeHtml(p.estado)}</td>
      <td>
        <select class="role-select" onchange="cambiarEstadoPedido(${p.id}, this.value)" title="Cambiar estado">
          <option value="">Cambiar...</option>
          <option value="pendiente">Pendiente</option>
          <option value="aceptado">Aceptado</option>
          <option value="en_preparacion">En preparación</option>
          <option value="listo">Listo</option>
          <option value="entregado">Entregado</option>
          <option value="cancelado">Cancelado</option>
        </select>
      </td>
    </tr>
  `).join('');
}

async function cambiarEstadoPedido(pedidoId, estado) {
  if (!estado) return;
  const data = await apiPut(`/pedidos/${pedidoId}/estado`, { estado });
  if (data.success) {
    showToast(`Pedido #${pedidoId} → ${estado}`, 'success');
    loadPedidosAdmin();
    loadDashboardStats();
  } else {
    swalError('Error', data.message);
  }
}

// ══════════════════════════════════════════════
//  MÓDULO DE REPORTES (Admin Sprint 4)
// ══════════════════════════════════════════════
function initReportesAdmin() {
  // Botón de generar reporte
  const btnGenerar = document.getElementById('btnGenerarReporte');
  if (btnGenerar) {
    btnGenerar.addEventListener('click', async () => {
      const tipo = document.getElementById('reporteTipo')?.value || 'ventas';
      const subtipo = document.getElementById('reporteSubtipo')?.value || '';
      const fechaDesde = document.getElementById('reporteFechaDesde')?.value || '';
      const fechaHasta = document.getElementById('reporteFechaHasta')?.value || '';
      await generarReporte(tipo, subtipo, fechaDesde, fechaHasta);
    });
  }

  // Botones de exportación
  const btnPDF = document.getElementById('btnExportPDF');
  if (btnPDF) btnPDF.addEventListener('click', () => exportarReporte('pdf'));

  const btnExcel = document.getElementById('btnExportExcel');
  if (btnExcel) btnExcel.addEventListener('click', () => exportarReporte('excel'));

  // Actualizar sub-tipo según tipo de reporte
  const tipoSelect = document.getElementById('reporteTipo');
  if (tipoSelect) tipoSelect.addEventListener('change', actualizarSubtipo);
}

function actualizarSubtipo() {
  const tipo = document.getElementById('reporteTipo')?.value;
  const subtipoContainer = document.getElementById('reporteSubtipoContainer');
  const subtipo = document.getElementById('reporteSubtipo');
  if (!subtipoContainer || !subtipo) return;

  if (tipo === 'ventas') {
    subtipoContainer.style.display = 'flex';
    subtipo.innerHTML = '<option value="diario">Diario</option><option value="semanal">Semanal</option><option value="mensual">Mensual</option>';
  } else {
    subtipoContainer.style.display = 'none';
  }
}

let currentReporteData = { tipo: 'ventas', data: null };

async function generarReporte(tipo, subtipo, fechaDesde, fechaHasta) {
  const contenedor = document.getElementById('reporteContenido');
  if (contenedor) contenedor.innerHTML = '<div style="text-align:center;padding:3rem"><i class="fa-solid fa-spinner fa-spin" style="font-size:2rem;color:var(--color-primary)"></i><p style="margin-top:1rem;color:var(--color-gray-500)">Generando reporte...</p></div>';

  try {
    let url = '', data;
    if (tipo === 'ventas') {
      url = `/reportes/ventas?tipo=${subtipo || 'diario'}`;
      if (fechaDesde) url += `&fecha_desde=${fechaDesde}`;
      if (fechaHasta) url += `&fecha_hasta=${fechaHasta}`;
      data = await apiGet(url);
      currentReporteData = { tipo: 'ventas', data, fechaDesde, fechaHasta };
      renderReporteVentas(data, contenedor);

    } else if (tipo === 'productos') {
      url = `/reportes/productos`;
      if (fechaDesde) url += `?fecha_desde=${fechaDesde}`;
      if (fechaHasta) url += `${fechaDesde ? '&' : '?'}fecha_hasta=${fechaHasta}`;
      data = await apiGet(url);
      currentReporteData = { tipo: 'productos', data, fechaDesde, fechaHasta };
      renderReporteProductos(data, contenedor);

    } else if (tipo === 'clientes') {
      url = `/reportes/clientes`;
      if (fechaDesde) url += `?fecha_desde=${fechaDesde}`;
      if (fechaHasta) url += `${fechaDesde ? '&' : '?'}fecha_hasta=${fechaHasta}`;
      data = await apiGet(url);
      currentReporteData = { tipo: 'clientes', data, fechaDesde, fechaHasta };
      renderReporteClientes(data, contenedor);

    } else if (tipo === 'pedidos-estado') {
      url = `/reportes/pedidos-estado`;
      if (fechaDesde) url += `?fecha_desde=${fechaDesde}`;
      if (fechaHasta) url += `${fechaDesde ? '&' : '?'}fecha_hasta=${fechaHasta}`;
      data = await apiGet(url);
      currentReporteData = { tipo: 'pedidos-estado', data, fechaDesde, fechaHasta };
      renderReportePedidosEstado(data, contenedor);
    }

    // Mostrar botones de exportar
    const exportBtns = document.getElementById('exportBtns');
    if (exportBtns) exportBtns.style.display = 'flex';

  } catch (err) {
    if (contenedor) contenedor.innerHTML = '<div style="text-align:center;padding:2rem;color:var(--color-error)"><i class="fa-solid fa-circle-xmark"></i> Error al generar el reporte</div>';
    console.error('Error en reporte:', err);
  }
}

function renderReporteVentas(data, contenedor) {
  if (!data?.ventas) { contenedor.innerHTML = '<p style="text-align:center;padding:2rem;color:var(--color-gray-400)">Sin datos para el período seleccionado.</p>'; return; }
  const total = data.ventas.reduce((s, v) => s + parseFloat(v.ingresos || 0), 0);
  const totalPedidos = data.ventas.reduce((s, v) => s + parseInt(v.total_pedidos || 0), 0);
  contenedor.innerHTML = `
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:1rem;margin-bottom:1.5rem">
      <div style="background:rgba(123,79,46,0.08);border-radius:12px;padding:1.25rem;text-align:center;border:1px solid rgba(123,79,46,0.15)">
        <p style="font-size:0.75rem;color:var(--color-gray-500);margin-bottom:0.3rem;text-transform:uppercase">Total Ingresos</p>
        <h3 style="font-size:1.5rem;font-weight:800;color:var(--color-primary)">$${total.toFixed(2)}</h3>
      </div>
      <div style="background:rgba(196,154,74,0.08);border-radius:12px;padding:1.25rem;text-align:center;border:1px solid rgba(196,154,74,0.2)">
        <p style="font-size:0.75rem;color:var(--color-gray-500);margin-bottom:0.3rem;text-transform:uppercase">Pedidos entregados</p>
        <h3 style="font-size:1.5rem;font-weight:800;color:var(--color-secondary)">${totalPedidos}</h3>
      </div>
    </div>
    <div class="table-wrapper">
      <table class="table">
        <thead><tr><th>Período</th><th>Pedidos</th><th>Ingresos</th></tr></thead>
        <tbody>
          ${data.ventas.length === 0
            ? '<tr><td colspan="3" style="text-align:center;padding:2rem;color:var(--color-gray-400)">Sin ventas en este período</td></tr>'
            : data.ventas.map(v => `<tr><td>${v.periodo}</td><td>${v.total_pedidos}</td><td style="font-weight:700;color:var(--color-primary)">$${parseFloat(v.ingresos).toFixed(2)}</td></tr>`).join('')
          }
        </tbody>
      </table>
    </div>`;
}

function renderReporteProductos(data, contenedor) {
  if (!data?.masVendidos) { contenedor.innerHTML = '<p>Sin datos.</p>'; return; }
  contenedor.innerHTML = `
    <h4 style="margin-bottom:1rem;color:var(--color-dark)"><i class="fa-solid fa-trophy" style="color:#C49A4A"></i> Productos Más Vendidos</h4>
    <div class="table-wrapper" style="margin-bottom:1.5rem">
      <table class="table">
        <thead><tr><th>#</th><th>Producto</th><th>Categoría</th><th>Precio</th><th>Stock</th><th>Unidades vendidas</th><th>Ingresos</th></tr></thead>
        <tbody>
          ${data.masVendidos.length === 0
            ? '<tr><td colspan="7" style="text-align:center;padding:2rem;color:var(--color-gray-400)">Sin ventas registradas aún</td></tr>'
            : data.masVendidos.map((p, i) => `<tr><td>${i+1}</td><td style="font-weight:600">${p.nombre}</td><td>${p.categoria||'—'}</td><td>$${parseFloat(p.precio||0).toFixed(2)}</td><td>${getStockBadge(p.stock||0)}</td><td style="text-align:center">${p.total_vendido}</td><td style="font-weight:700;color:var(--color-primary)">$${parseFloat(p.ingresos||0).toFixed(2)}</td></tr>`).join('')
          }
        </tbody>
      </table>
    </div>
    <h4 style="margin-bottom:1rem;color:var(--color-dark)"><i class="fa-solid fa-triangle-exclamation" style="color:#E67E22"></i> Productos con Bajo Stock</h4>
    <div class="table-wrapper">
      <table class="table">
        <thead><tr><th>Producto</th><th>Categoría</th><th>Precio</th><th>Stock actual</th></tr></thead>
        <tbody>
          ${data.bajoStock.length === 0
            ? '<tr><td colspan="4" style="text-align:center;padding:1.5rem;color:var(--color-success)">✅ Todos los productos tienen stock suficiente</td></tr>'
            : data.bajoStock.map(p => `<tr><td style="font-weight:600">${p.nombre}</td><td>${p.categoria||'—'}</td><td>$${parseFloat(p.precio).toFixed(2)}</td><td>${getStockBadge(p.stock)}</td></tr>`).join('')
          }
        </tbody>
      </table>
    </div>`;
}

function renderReporteClientes(data, contenedor) {
  if (!data?.clientes) { contenedor.innerHTML = '<p>Sin datos.</p>'; return; }
  contenedor.innerHTML = `
    <div class="table-wrapper">
      <table class="table">
        <thead><tr><th>#</th><th>Cliente</th><th>Email</th><th>Teléfono</th><th>Pedidos</th><th>Total gastado</th></tr></thead>
        <tbody>
          ${data.clientes.length === 0
            ? '<tr><td colspan="6" style="text-align:center;padding:2rem;color:var(--color-gray-400)">Sin clientes</td></tr>'
            : data.clientes.map((c, i) => `<tr><td>${i+1}</td><td style="font-weight:600">${c.nombre} ${c.apellido}</td><td style="font-size:0.85rem;color:var(--color-gray-500)">${c.email}</td><td>${c.telefono||'—'}</td><td style="text-align:center"><strong>${c.total_pedidos}</strong></td><td style="font-weight:700;color:var(--color-primary)">$${c.total_gastado.toFixed(2)}</td></tr>`).join('')
          }
        </tbody>
      </table>
    </div>`;
}

function renderReportePedidosEstado(data, contenedor) {
  if (!data?.pedidos) { contenedor.innerHTML = '<p>Sin datos.</p>'; return; }
  const etiquetas = { pendiente: 'Pendiente', aceptado: 'Aceptado', en_preparacion: 'En preparación', listo: 'Listo', entregado: 'Entregado', cancelado: 'Cancelado' };
  contenedor.innerHTML = `
    <div class="table-wrapper">
      <table class="table">
        <thead><tr><th>Estado</th><th>Cantidad de pedidos</th></tr></thead>
        <tbody>
          ${data.pedidos.length === 0
            ? '<tr><td colspan="2" style="text-align:center;padding:2rem;color:var(--color-gray-400)">Sin pedidos</td></tr>'
            : data.pedidos.map(p => `<tr><td>${getEstadoBadgeHtml(p.estado)}</td><td style="font-weight:700;font-size:1.1rem">${p.cantidad}</td></tr>`).join('')
          }
        </tbody>
      </table>
    </div>`;
}

async function exportarReporte(formato) {
  const tipo = currentReporteData.tipo === 'pedidos-estado' ? 'ventas' : currentReporteData.tipo;
  const fechaDesde = currentReporteData.fechaDesde || '';
  const fechaHasta = currentReporteData.fechaHasta || '';
  const session = getSession();

  let url = `/api/reportes/exportar/${formato}?tipo=${tipo}`;
  if (fechaDesde) url += `&fecha_desde=${fechaDesde}`;
  if (fechaHasta) url += `&fecha_hasta=${fechaHasta}`;

  showToast(`Generando ${formato.toUpperCase()}...`, 'info');

  try {
    const response = await fetch(url, { headers: { 'Authorization': `Bearer ${session?.token}` } });
    if (!response.ok) throw new Error('Error al generar el archivo');
    const blob = await response.blob();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `reporte_${tipo}_${Date.now()}.${formato === 'pdf' ? 'pdf' : 'xlsx'}`;
    document.body.appendChild(a); a.click(); a.remove();
    showToast(`${formato.toUpperCase()} descargado correctamente`, 'success');
  } catch (err) {
    swalError('Error', `No se pudo exportar el reporte en ${formato.toUpperCase()}.`);
    console.error(err);
  }
}

// ── Badge helpers ──────────────────────────────
function getEstadoBadgeHtml(estado) {
  const badges = {
    pendiente:      '<span class="badge" style="background:rgba(52,152,219,0.12);color:#1A6FA8"><i class="fa-solid fa-clock"></i> Pendiente</span>',
    aceptado:       '<span class="badge" style="background:rgba(196,154,74,0.12);color:#b7770d"><i class="fa-solid fa-check"></i> Aceptado</span>',
    en_preparacion: '<span class="badge" style="background:rgba(230,126,34,0.12);color:#E67E22"><i class="fa-solid fa-fire"></i> En preparación</span>',
    listo:          '<span class="badge" style="background:rgba(46,125,82,0.12);color:#2E7D52"><i class="fa-solid fa-check-double"></i> Listo</span>',
    entregado:      '<span class="badge" style="background:rgba(46,125,82,0.12);color:#1e8449"><i class="fa-solid fa-circle-check"></i> Entregado</span>',
    cancelado:      '<span class="badge" style="background:rgba(231,76,60,0.12);color:#E74C3C"><i class="fa-solid fa-circle-xmark"></i> Cancelado</span>',
  };
  return badges[estado] || `<span class="badge">${estado}</span>`;
}

// ══════════════════════════════════════════════
//  DASHBOARD EMPLEADO
// ══════════════════════════════════════════════
function initEmpleadoDashboard() {
  const session = requireAuth([2]);
  if (!session) return;

  initSidebar(session.user);

  const topbarName = document.getElementById('topbarUserName');
  if (topbarName) topbarName.textContent = `${session.user.nombre} ${session.user.apellido}`;

  const topbarAvatar = document.getElementById('topbarAvatar');
  if (topbarAvatar) topbarAvatar.textContent = session.user.nombre.charAt(0).toUpperCase();

  const welcomeName = document.getElementById('welcomeName');
  if (welcomeName) welcomeName.textContent = session.user.nombre;

  showDashboardSection('overview');

  // Sprint 4: cargar pedidos reales y notificaciones
  loadPedidosEmpleado();
  window._loadPedidosEmpleado = loadPedidosEmpleado;

  if (window.lpSocket) {
    window.lpSocket.initSocket(session.user);
    window.lpSocket.initNotifPanel();
  }
}

async function loadPedidosEmpleado() {
  try {
    const data = await apiGet('/pedidos');
    if (!data.success) return;

    const hoy = new Date().toDateString();
    const pedidosHoy = data.pedidos.filter(p => new Date(p.fecha_pedido).toDateString() === hoy);

    // Stats
    const setEl = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setEl('statPedidosHoy', pedidosHoy.length);
    setEl('statEnProceso', pedidosHoy.filter(p => ['aceptado','en_preparacion'].includes(p.estado)).length);
    setEl('statCompletados', pedidosHoy.filter(p => p.estado === 'entregado').length);
    setEl('statEnHorno', pedidosHoy.filter(p => p.estado === 'en_preparacion').length);

    // Tabla en overview
    const tbody = document.getElementById('pedidosHoyBody');
    if (tbody) {
      tbody.innerHTML = pedidosHoy.length === 0
        ? '<tr><td colspan="5" style="text-align:center;padding:2rem;color:var(--color-gray-400)">Sin pedidos hoy</td></tr>'
        : pedidosHoy.slice(0, 8).map(p => `
          <tr data-pedido-id="${p.id}">
            <td><strong>#${p.id}</strong></td>
            <td>${p.detalles?.slice(0,2).map(d => `${d.producto?.nombre || '—'} ×${d.cantidad}`).join(', ') || '—'}</td>
            <td>${p.cliente ? `${p.cliente.nombre} ${p.cliente.apellido}` : '—'}</td>
            <td class="pedido-estado-badge">${getEstadoBadgeHtml(p.estado)}</td>
            <td>
              <select class="role-select" onchange="cambiarEstadoPedidoEmpleado(${p.id}, this.value)">
                <option value="">Cambiar...</option>
                <option value="aceptado">Aceptar</option>
                <option value="en_preparacion">En preparación</option>
                <option value="listo">Listo</option>
                <option value="entregado">Entregado</option>
                <option value="cancelado">Cancelar</option>
              </select>
            </td>
          </tr>`).join('');
    }

    // Sección pedidos completa
    const tbodyAll = document.getElementById('pedidosEmpleadoBody');
    if (tbodyAll) {
      tbodyAll.innerHTML = data.pedidos.length === 0
        ? '<tr><td colspan="5" style="text-align:center;padding:2rem;color:var(--color-gray-400)">Sin pedidos</td></tr>'
        : data.pedidos.map(p => `
          <tr data-pedido-id="${p.id}">
            <td><strong>#${p.id}</strong></td>
            <td>${p.detalles?.map(d => `${d.producto?.nombre || '—'} ×${d.cantidad}`).join(', ') || '—'}</td>
            <td>${p.cliente ? `${p.cliente.nombre} ${p.cliente.apellido}` : '—'}</td>
            <td class="pedido-estado-badge">${getEstadoBadgeHtml(p.estado)}</td>
            <td>
              <select class="role-select" onchange="cambiarEstadoPedidoEmpleado(${p.id}, this.value)">
                <option value="">Cambiar...</option>
                <option value="aceptado">Aceptar</option>
                <option value="en_preparacion">En preparación</option>
                <option value="listo">Listo</option>
                <option value="entregado">Entregado</option>
                <option value="cancelado">Cancelar</option>
              </select>
            </td>
          </tr>`).join('');
    }
  } catch (err) { console.error('Error cargando pedidos empleado:', err); }
}

async function cambiarEstadoPedidoEmpleado(pedidoId, estado) {
  if (!estado) return;
  const data = await apiPut(`/pedidos/${pedidoId}/estado`, { estado });
  if (data.success) { showToast(`Pedido #${pedidoId} → ${estado}`, 'success'); loadPedidosEmpleado(); }
  else swalError('Error', data.message);
}

// ══════════════════════════════════════════════
//  DASHBOARD CLIENTE
// ══════════════════════════════════════════════
function initClienteDashboard() {
  const session = requireAuth([3]);
  if (!session) return;

  initSidebar(session.user);

  const topbarName = document.getElementById('topbarUserName');
  if (topbarName) topbarName.textContent = `${session.user.nombre} ${session.user.apellido}`;

  const welcomeName = document.getElementById('welcomeName');
  if (welcomeName) welcomeName.textContent = session.user.nombre;

  const userEmail    = document.getElementById('userEmail');
  const userTelefono = document.getElementById('userTelefono');
  const userFecha    = document.getElementById('userFecha');
  const userRol      = document.getElementById('userRol');

  if (userEmail)    userEmail.textContent    = session.user.email;
  if (userTelefono) userTelefono.textContent = session.user.telefono || 'No registrado';
  if (userFecha)    userFecha.textContent    = new Date(session.user.fecha_creacion).toLocaleDateString('es-ES', { year:'numeric', month:'long', day:'numeric' });
  if (userRol)      userRol.textContent      = session.user.nombre_rol;

  // Sprint 4: cargar catálogo y pedidos reales
  loadCatalogoCliente();
  loadMisPedidos();
  window._loadMisPedidos = loadMisPedidos;

  // Socket.IO para actualizaciones de pedido en tiempo real
  if (window.lpSocket) {
    window.lpSocket.initSocket(session.user);
  }

  showDashboardSection('catalogo');
}

async function loadCatalogoCliente() {
  try {
    const data = await apiGet('/productos');
    if (!data.success) return;
    const grid = document.getElementById('productGrid');
    if (!grid) return;

    if (!data.productos.length) {
      grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:3rem;color:var(--color-gray-400)"><i class="fa-solid fa-store" style="font-size:3rem;display:block;margin-bottom:1rem"></i>Sin productos disponibles</div>';
      return;
    }

    // Mantener el carrito en memoria
    const carrito = window._carrito || {};
    window._carrito = carrito;

    grid.innerHTML = data.productos.map(p => {
      const tagConfig = { 'pan-dulce': { label: '🔥 Popular', class: '' }, 'pan-salado': { label: '❤️ Favorito', class: '' }, artesanal: { label: '🌿 Artesanal', class: '' }, reposteria: { label: '⭐ Especial', class: '' } };
      const tag = tagConfig[p.categoria] || { label: '🥖 Nuevo' };
      const sinStock = p.stock === 0;
      return `
        <article class="product-card${sinStock ? ' product-out' : ''}" role="listitem" data-cat="${p.categoria}" data-name="${p.nombre.toLowerCase()}" data-id="${p.id}">
          <div class="product-image" style="position:relative">
            ${p.imagen ? `<img src="${p.imagen}" alt="${p.nombre}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">
                          <div style="display:none;align-items:center;justify-content:center;height:100%;font-size:3.5rem;background:rgba(123,79,46,0.05)">🥖</div>`
                        : `<div style="display:flex;align-items:center;justify-content:center;height:100%;font-size:3.5rem;background:rgba(123,79,46,0.05)">🥖</div>`}
            <span class="product-tag">${tag.label}</span>
            ${sinStock ? '<div style="position:absolute;inset:0;background:rgba(0,0,0,0.4);display:flex;align-items:center;justify-content:center;border-radius:inherit"><span style="color:white;font-weight:700;font-size:0.9rem;background:rgba(231,76,60,0.9);padding:0.4rem 1rem;border-radius:999px">Sin stock</span></div>' : ''}
          </div>
          <div class="product-body">
            <span class="product-category">${p.categoria ? p.categoria.replace('-', ' ') : 'General'}</span>
            <h3 class="product-name">${p.nombre}</h3>
            <p class="product-desc">${p.descripcion || ''}</p>
            <div class="product-footer">
              <span class="product-price">$${parseFloat(p.precio).toFixed(2)}</span>
              ${sinStock
                ? '<button class="btn btn-outline btn-sm" disabled><i class="fa-solid fa-ban"></i> Agotado</button>'
                : `<button class="btn btn-primary btn-sm" onclick="agregarAlCarrito(${p.id},'${p.nombre}',${p.precio})" id="addCart${p.id}"><i class="fa-solid fa-cart-plus"></i> Agregar</button>`
              }
            </div>
          </div>
        </article>`;
    }).join('');
  } catch (err) { console.error('Error cargando catálogo:', err); }
}

// Carrito del cliente
let carrito = {};
let carritoTotal = 0;

function agregarAlCarrito(id, nombre, precio) {
  if (!carrito[id]) { carrito[id] = { id, nombre, precio: parseFloat(precio), cantidad: 0 }; }
  carrito[id].cantidad++;
  carritoTotal = Object.values(carrito).reduce((s, p) => s + p.precio * p.cantidad, 0);
  showToast(`🛒 ${nombre} agregado al carrito`, 'success');
  actualizarCarritoUI();
}

function actualizarCarritoUI() {
  const count = Object.values(carrito).reduce((s, p) => s + p.cantidad, 0);
  const badge = document.getElementById('cartBadge');
  if (badge) { badge.textContent = count; badge.style.display = count > 0 ? 'flex' : 'none'; }
  const totalEl = document.getElementById('carritoTotal');
  if (totalEl) totalEl.textContent = `$${carritoTotal.toFixed(2)}`;
  renderCarritoItems();
}

function renderCarritoItems() {
  const lista = document.getElementById('carritoItems');
  if (!lista) return;
  const items = Object.values(carrito);
  if (!items.length) {
    lista.innerHTML = '<p style="text-align:center;padding:1.5rem;color:var(--color-gray-400)">Tu carrito está vacío</p>';
    return;
  }
  lista.innerHTML = items.map(item => `
    <div style="display:flex;justify-content:space-between;align-items:center;padding:0.75rem;border-bottom:1px solid var(--color-gray-100)">
      <div>
        <p style="font-weight:600;font-size:0.875rem;margin:0">${item.nombre}</p>
        <p style="font-size:0.78rem;color:var(--color-gray-500);margin:0">$${item.precio.toFixed(2)} × ${item.cantidad}</p>
      </div>
      <div style="display:flex;align-items:center;gap:0.5rem">
        <span style="font-weight:700;color:var(--color-primary)">$${(item.precio * item.cantidad).toFixed(2)}</span>
        <button onclick="quitarDelCarrito(${item.id})" style="border:none;background:none;color:var(--color-error);cursor:pointer;padding:0.25rem"><i class="fa-solid fa-xmark"></i></button>
      </div>
    </div>`).join('');
}

function quitarDelCarrito(id) {
  if (carrito[id]) {
    carrito[id].cantidad--;
    if (carrito[id].cantidad <= 0) delete carrito[id];
    carritoTotal = Object.values(carrito).reduce((s, p) => s + p.precio * p.cantidad, 0);
    actualizarCarritoUI();
  }
}

async function realizarPedido() {
  const items = Object.values(carrito);
  if (!items.length) { showToast('Tu carrito está vacío', 'warning'); return; }

  const confirmed = await swalConfirm(
    '¿Confirmar pedido?',
    `Total: $${carritoTotal.toFixed(2)} — ${items.length} producto(s)`,
    '✅ Sí, hacer pedido'
  );
  if (!confirmed) return;

  const data = await apiPost('/pedidos', {
    items: items.map(i => ({ producto_id: i.id, cantidad: i.cantidad })),
    notas: document.getElementById('notasPedido')?.value || ''
  });

  if (data.success) {
    carrito = {};
    carritoTotal = 0;
    actualizarCarritoUI();
    swalSuccess('¡Pedido realizado!', `Tu pedido #${data.pedido.id} fue creado exitosamente. Te notificaremos cuando esté listo.`);
    document.getElementById('linkPedidos')?.click();
    loadMisPedidos();
  } else {
    swalError('Error al realizar pedido', data.message);
  }
}

async function loadMisPedidos() {
  try {
    const data = await apiGet('/pedidos/mis-pedidos');
    if (!data.success) return;

    const container = document.getElementById('misPedidosContainer');
    if (!container) return;

    if (!data.pedidos.length) {
      container.innerHTML = `
        <div class="card" style="margin-bottom:1rem">
          <div class="card-body" style="text-align:center;padding:3rem">
            <i class="fa-solid fa-box-open" style="font-size:3.5rem;color:var(--color-gray-300);margin-bottom:1rem;display:block"></i>
            <h3 style="font-family:var(--font-heading);font-size:1.5rem;color:var(--color-dark);margin-bottom:0.5rem">Aún no tienes pedidos</h3>
            <p style="color:var(--color-gray-500);max-width:350px;margin:0 auto 1.5rem">¡Haz tu primer pedido en nuestro catálogo y disfruta el sabor de La Preferida!</p>
            <button class="btn btn-primary" onclick="document.getElementById('linkCatalogo').click()" id="goCatalogBtn">
              <i class="fa-solid fa-store"></i> Ver catálogo
            </button>
          </div>
        </div>`;
      return;
    }

    container.innerHTML = data.pedidos.map(p => `
      <div class="card" style="margin-bottom:1rem" data-pedido-id="${p.id}">
        <div class="card-header">
          <h3 class="card-title"><i class="fa-solid fa-box"></i> Pedido #${p.id}</h3>
          <span class="pedido-estado-badge">${getEstadoBadgeHtml(p.estado)}</span>
        </div>
        <div class="card-body">
          <!-- Barra de progreso -->
          ${getPedidoProgress(p.estado)}
          <ul style="margin:1rem 0;padding:0;list-style:none;display:grid;gap:0.5rem">
            ${(p.detalles || []).map(d => `
              <li style="display:flex;justify-content:space-between;font-size:0.875rem;padding:0.5rem;background:var(--color-gray-100);border-radius:8px">
                <span>${d.producto?.nombre || '—'} × ${d.cantidad}</span>
                <span style="font-weight:600;color:var(--color-primary)">$${parseFloat(d.subtotal).toFixed(2)}</span>
              </li>`).join('')}
          </ul>
          <div style="display:flex;justify-content:space-between;align-items:center;padding-top:0.75rem;border-top:1px solid var(--color-gray-100)">
            <span style="font-size:0.82rem;color:var(--color-gray-500)">${new Date(p.fecha_pedido).toLocaleDateString('es-ES', {year:'numeric',month:'long',day:'numeric',hour:'2-digit',minute:'2-digit'})}</span>
            <span style="font-weight:800;font-size:1.1rem;color:var(--color-primary)">Total: $${parseFloat(p.total).toFixed(2)}</span>
          </div>
          ${p.estado === 'pendiente' ? `<button class="btn btn-danger btn-sm" style="margin-top:0.75rem" onclick="cancelarPedidoCliente(${p.id})"><i class="fa-solid fa-xmark"></i> Cancelar pedido</button>` : ''}
        </div>
      </div>`).join('');
  } catch (err) { console.error('Error cargando mis pedidos:', err); }
}

function getPedidoProgress(estado) {
  const steps = ['pendiente', 'aceptado', 'en_preparacion', 'listo', 'entregado'];
  const icons  = ['fa-clock', 'fa-check', 'fa-fire', 'fa-check-double', 'fa-circle-check'];
  const labels = ['Pendiente', 'Aceptado', 'Preparando', 'Listo', 'Entregado'];
  if (estado === 'cancelado') return '<div style="text-align:center;padding:0.75rem;background:rgba(231,76,60,0.08);border-radius:8px;color:#E74C3C;font-size:0.875rem"><i class="fa-solid fa-circle-xmark"></i> Pedido cancelado</div>';
  const currentIdx = steps.indexOf(estado);
  return `
    <div style="display:flex;align-items:center;justify-content:space-between;margin:0.75rem 0;overflow-x:auto;padding:0.25rem 0">
      ${steps.map((s, i) => {
        const done = i < currentIdx;
        const active = i === currentIdx;
        const color = done || active ? 'var(--color-primary)' : 'var(--color-gray-300)';
        return `<div style="display:flex;flex-direction:column;align-items:center;flex:1;position:relative;min-width:55px">
          ${i > 0 ? `<div style="position:absolute;top:14px;right:50%;width:100%;height:2px;background:${done ? 'var(--color-primary)' : 'var(--color-gray-200)'}"></div>` : ''}
          <div style="width:28px;height:28px;border-radius:50%;background:${active ? 'var(--color-primary)' : done ? 'rgba(123,79,46,0.12)' : 'var(--color-gray-200)'};border:2px solid ${color};display:flex;align-items:center;justify-content:center;position:relative;z-index:1">
            <i class="fa-solid ${icons[i]}" style="font-size:0.65rem;color:${color}"></i>
          </div>
          <span style="font-size:0.6rem;margin-top:0.3rem;color:${color};font-weight:${active?'700':'400'};text-align:center">${labels[i]}</span>
        </div>`;
      }).join('')}
    </div>`;
}

async function cancelarPedidoCliente(pedidoId) {
  const ok = await swalConfirm('¿Cancelar pedido?', `¿Deseas cancelar el pedido #${pedidoId}?`, 'Sí, cancelar');
  if (!ok) return;
  const data = await apiDelete(`/pedidos/${pedidoId}`);
  if (data.success) { showToast('Pedido cancelado', 'warning'); loadMisPedidos(); }
  else swalError('Error', data.message);
}

// ── Animación de números ─────────────────────────
function animateNumber(el, target, duration = 800) {
  const startTime = performance.now();
  function update(t) {
    const progress = Math.min((t - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.floor(eased * target);
    if (progress < 1) requestAnimationFrame(update);
  }
  requestAnimationFrame(update);
}

// ── Navbar home ──────────────────────────────────
function initHomeNavbar() {
  const session = getSession();
  const loginBtn    = document.getElementById('navLoginBtn');
  const registerBtn = document.getElementById('navRegisterBtn');
  const dashboardBtn= document.getElementById('navDashboardBtn');

  if (session) {
    if (loginBtn)    loginBtn.style.display    = 'none';
    if (registerBtn) registerBtn.style.display = 'none';
    if (dashboardBtn) {
      dashboardBtn.style.display = 'inline-flex';
      dashboardBtn.innerHTML = '<i class="fa-solid fa-gauge"></i> Mi Cuenta';
      dashboardBtn.href = getRoleRoute(session.user.rol_id);
    }
  }

  // Navbar scroll effect
  const navbar = document.getElementById('navbar');
  if (navbar) {
    window.addEventListener('scroll', () => {
      navbar.classList.toggle('scrolled', window.scrollY > 50);
    });
  }

  // Hamburger menu
  const hamburger = document.getElementById('hamburger');
  const navLinks  = document.getElementById('navLinks');
  if (hamburger && navLinks) {
    hamburger.addEventListener('click', () => navLinks.classList.toggle('open'));
  }

  // Scroll reveal
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.animation = 'fadeInUp 0.6s ease both';
        entry.target.style.opacity = '1';
      }
    });
  }, { threshold: 0.08 });

  document.querySelectorAll('.product-card, .feature-card, .stat-card').forEach(el => {
    el.style.opacity = '0';
    observer.observe(el);
  });
}

// ── Export globals ───────────────────────────────
window.lpDashboard = {
  initAdminDashboard,
  initEmpleadoDashboard,
  initClienteDashboard,
  initHomeNavbar,
  changeUserRole,
  deleteUser,
  showToast,
  swalSuccess,
  swalError,
  swalConfirm
};

// Exponer directamente para onclick en HTML
window.changeUserRole          = changeUserRole;
window.deleteUser              = deleteUser;
window.showToast               = showToast;
window._loadAdminStats         = loadAdminStats;
window._loadUsersTable         = loadUsersTable;
window._loadDashboardStats     = loadDashboardStats;
window._loadDashboardCharts    = loadDashboardCharts;
window._loadPedidosTable       = loadPedidosAdmin;
window.editProducto            = editProducto;
window.deleteProducto          = deleteProducto;
window.showCrearProductoModal  = showCrearProductoModal;
window.cambiarEstadoPedido     = cambiarEstadoPedido;
window.cambiarEstadoPedidoEmpleado = cambiarEstadoPedidoEmpleado;
window.agregarAlCarrito        = agregarAlCarrito;
window.quitarDelCarrito        = quitarDelCarrito;
window.realizarPedido          = realizarPedido;
window.cancelarPedidoCliente   = cancelarPedidoCliente;
window._loadPedidosEmpleado    = loadPedidosEmpleado;
window._loadMisPedidos         = loadMisPedidos;
window.generarReporte          = generarReporte;
window.exportarReporte         = exportarReporte;
