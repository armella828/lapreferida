/* =============================================
   La Preferida — Dashboard JS (Sprint 4)
   Lógica común de dashboards + role guard
   Mantiene toda la funcionalidad Sprint 1-3
   ============================================= */

// URL base del backend — inyectada desde window.__API_URL__ (definida en cada HTML
// mediante %VITE_API_URL% que Vite reemplaza en build y en el servidor de desarrollo).
// Si no está definida, usa ruta relativa para compatibilidad local.
const API_BASE = (function() {
  if (typeof window === 'undefined') return '/api';
  const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  let base = window.__API_URL__ || '';
  if (!base || base.includes('%') || (!isLocal && base.includes('localhost'))) {
    base = '';
  }
  return base ? `${base}/api` : '/api';
})();

// ── Session helpers ─────────────────────────────
function getSession() {
  const token = localStorage.getItem('lp_token');
  const user = localStorage.getItem('lp_user');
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
async function handleApiResponse(response) {
  if (response.status === 401 || response.status === 403) {
    clearSession();
    alert('Tu sesión ha expirado o el token es inválido. Por favor, inicia sesión nuevamente.');
    window.location.href = '/login.html';
    return { success: false, message: 'Sesión expirada' };
  }
  return response.json();
}

async function apiGet(endpoint) {
  const s = getSession();
  const r = await fetch(`${API_BASE}${endpoint}`, {
    headers: { 'Authorization': `Bearer ${s?.token}`, 'Content-Type': 'application/json' }
  });
  return handleApiResponse(r);
}

async function apiPost(endpoint, body) {
  const s = getSession();
  const r = await fetch(`${API_BASE}${endpoint}`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${s?.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  return handleApiResponse(r);
}

async function apiPut(endpoint, body) {
  const s = getSession();
  const r = await fetch(`${API_BASE}${endpoint}`, {
    method: 'PUT',
    headers: { 'Authorization': `Bearer ${s?.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  return handleApiResponse(r);
}

async function apiDelete(endpoint) {
  const s = getSession();
  const r = await fetch(`${API_BASE}${endpoint}`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${s?.token}` }
  });
  return handleApiResponse(r);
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
  const sidebarName = document.getElementById('sidebarUserName');
  const sidebarRole = document.getElementById('sidebarUserRole');
  const sidebarAvatar = document.getElementById('sidebarAvatar');

  if (sidebarName) sidebarName.textContent = `${user.nombre} ${user.apellido}`;
  if (sidebarRole) sidebarRole.textContent = user.nombre_rol;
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
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebarOverlay');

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

async function loadDescuentos() {
  const body = document.getElementById('descuentosBody');
  if (!body) return;
  const data = await apiGet('/descuentos');
  if (!data.success) {
    body.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:2rem;color:var(--color-error)">${data.message || 'No se pudieron cargar los descuentos.'}</td></tr>`;
    return;
  }
  if (!data.descuentos.length) {
    body.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:2rem;color:var(--color-gray-500)">Aún no hay descuentos creados.</td></tr>';
    return;
  }
  body.innerHTML = data.descuentos.map(item => {
    const vencimiento = item.fecha_expiracion ? item.fecha_expiracion.slice(0, 10) : 'Sin vencimiento';
    const usos = Number(item.max_usos) > 0 ? `${item.usos} / ${item.max_usos}` : `${item.usos} (ilimitado)`;
    return `<tr>
      <td style="padding:0.5rem;font-weight:700">${item.codigo}</td>
      <td style="padding:0.5rem">${Number(item.porcentaje).toFixed(2)}%</td>
      <td style="padding:0.5rem">${usos}</td>
      <td style="padding:0.5rem">${vencimiento}</td>
      <td style="padding:0.5rem;color:${item.activo ? '#1e8449' : '#C0392B'};font-weight:700">${item.activo ? 'Activo' : 'Inactivo'}</td>
      <td style="padding:0.5rem;white-space:nowrap">
        <button class="btn btn-outline btn-sm" onclick="cambiarEstadoDescuento(${item.id}, ${!item.activo})">${item.activo ? 'Desactivar' : 'Activar'}</button>
        <button class="btn btn-danger btn-sm" onclick="eliminarDescuento(${item.id})"><i class="fa-solid fa-trash-can"></i></button>
      </td>
    </tr>`;
  }).join('');
}

async function crearDescuento() {
  const codigo = document.getElementById('descuentoCodigo')?.value.trim();
  const porcentaje = document.getElementById('descuentoPorcentaje')?.value;
  const maxUsos = document.getElementById('descuentoMaxUsos')?.value;
  const fechaExpiracion = document.getElementById('descuentoExpiracion')?.value;
  if (!codigo || !porcentaje) {
    showToast('Completa el código y el porcentaje.', 'error');
    return;
  }
  const data = await apiPost('/descuentos', { codigo, porcentaje, max_usos: maxUsos, fecha_expiracion: fechaExpiracion });
  if (data.success) {
    showToast(`Descuento ${data.descuento.codigo} creado`, 'success');
    document.getElementById('descuentoCodigo').value = '';
    document.getElementById('descuentoPorcentaje').value = '';
    document.getElementById('descuentoMaxUsos').value = '0';
    document.getElementById('descuentoExpiracion').value = '';
    loadDescuentos();
  } else {
    showToast(data.message || 'No se pudo crear el descuento.', 'error');
  }
}

async function cambiarEstadoDescuento(id, activo) {
  const data = await apiPut(`/descuentos/${id}`, { activo });
  if (data.success) {
    showToast(activo ? 'Descuento activado' : 'Descuento desactivado', 'success');
    loadDescuentos();
  } else {
    showToast(data.message || 'No se pudo actualizar.', 'error');
  }
}

async function eliminarDescuento(id) {
  const confirmado = await swalConfirm('¿Eliminar descuento?', 'El código dejará de estar disponible.', 'Sí, eliminar');
  if (!confirmado) return;
  const data = await apiDelete(`/descuentos/${id}`);
  if (data.success) {
    showToast('Descuento eliminado', 'success');
    loadDescuentos();
  } else {
    showToast(data.message || 'No se pudo eliminar.', 'error');
  }
}

window.loadDescuentos = loadDescuentos;
window.crearDescuento = crearDescuento;
window.cambiarEstadoDescuento = cambiarEstadoDescuento;
window.eliminarDescuento = eliminarDescuento;

let pronosticoDiaSeleccionado = null;

async function loadAnalytics() {
  const target = document.getElementById('analyticsContent');
  if (!target) return;

  const data = await apiGet('/analytics/resumen');
  if (!data.success) {
    target.innerHTML = `<p style="color:var(--color-gray-500);font-size:0.85rem">${data.message || 'No se pudo cargar el análisis.'}</p>`;
    return;
  }

  const money = value => `Bs. ${Number(value || 0).toFixed(2)}`;
  const dias = [...new Set((data.pronostico || []).map(item => item.fecha))].sort();
  const diaPorFecha = {};
  (data.pronostico || []).forEach(item => { diaPorFecha[item.fecha] = item.dia; });
  if (!pronosticoDiaSeleccionado || !dias.includes(pronosticoDiaSeleccionado)) {
    pronosticoDiaSeleccionado = dias.length ? dias[0] : null;
  }
  const forecast = (data.pronostico || [])
    .filter(item => item.fecha === pronosticoDiaSeleccionado && item.cantidad > 0)
    .sort((a, b) => b.cantidad - a.cantidad);
  const etiquetaDia = fecha => `${diaPorFecha[fecha] || ''} ${Number(fecha.slice(8, 10))}`.trim();
  const diaOptions = dias.map(fecha => `<option value="${fecha}" ${fecha === pronosticoDiaSeleccionado ? 'selected' : ''}>${etiquetaDia(fecha)}</option>`).join('');
  const critical = (data.reposicion || []).filter(item => item.estado === 'crítico');
  const high = (data.reposicion || []).filter(item => item.estado === 'alto');
  const clientesPorMes = data.clientes_por_mes || [];
  const colorFor = state => state === 'crítico' ? '#C0392B' : state === 'alto' ? '#E67E22' : '#1e8449';

  const repRows = (data.reposicion || []).slice(0, 6).map(item => `
    <tr>
      <td style="padding:0.4rem 0.5rem;font-size:0.8rem">${item.producto}</td>
      <td style="padding:0.4rem 0.5rem;font-size:0.8rem;text-align:center">${item.stock}</td>
      <td style="padding:0.4rem 0.5rem;font-size:0.8rem;text-align:center">${item.cobertura_dias}</td>
      <td style="padding:0.4rem 0.5rem;font-size:0.8rem;text-align:center;color:${colorFor(item.estado)};font-weight:700">${item.estado}</td>
      <td style="padding:0.4rem 0.5rem;font-size:0.8rem;text-align:center">${item.sugerencia || '—'}</td>
    </tr>`).join('');

  const peakRows = (data.horas_pico || []).slice(0, 5).map(item => `
    <tr>
      <td style="padding:0.4rem 0.5rem;font-size:0.8rem">${item.dia}</td>
      <td style="padding:0.4rem 0.5rem;font-size:0.8rem;text-align:center">${item.hora}</td>
      <td style="padding:0.4rem 0.5rem;font-size:0.8rem;text-align:center">${item.pedidos}</td>
    </tr>`).join('');

  const forecastRows = forecast.map(item => `
    <tr>
      <td style="padding:0.4rem 0.5rem;font-size:0.8rem">${item.producto}</td>
      <td style="padding:0.4rem 0.5rem;font-size:0.8rem;text-align:center">${item.cantidad}</td>
    </tr>`).join('');

  const clientesRows = clientesPorMes.map(item => `
    <tr>
      <td style="padding:0.4rem 0.5rem;font-size:0.8rem">${item.mes}</td>
      <td style="padding:0.4rem 0.5rem;font-size:0.8rem;text-align:center">${item.clientes}</td>
    </tr>`).join('');

  target.innerHTML = `
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:0.75rem;margin-bottom:1.25rem">
      <div style="padding:0.75rem;background:var(--color-gray-100);border-radius:var(--radius-md)">
        <p style="font-size:0.7rem;color:var(--color-gray-500);text-transform:uppercase">Ingresos (${data.resumen.dias} días)</p>
        <p style="font-weight:800;color:var(--color-primary)">${money(data.resumen.ingresos)}</p>
      </div>
      <div style="padding:0.75rem;background:var(--color-gray-100);border-radius:var(--radius-md)">
        <p style="font-size:0.7rem;color:var(--color-gray-500);text-transform:uppercase">Ticket promedio</p>
        <p style="font-weight:800;color:var(--color-primary)">${money(data.resumen.ticket_promedio)}</p>
      </div>
      <div style="padding:0.75rem;background:var(--color-gray-100);border-radius:var(--radius-md)">
        <p style="font-size:0.7rem;color:var(--color-gray-500);text-transform:uppercase">Error de pronóstico (MAE)</p>
        <p style="font-weight:800;color:var(--color-primary)">${Number(data.precision.mae).toFixed(2)} und.</p>
      </div>
      <div style="padding:0.75rem;background:var(--color-gray-100);border-radius:var(--radius-md)">
        <p style="font-size:0.7rem;color:var(--color-gray-500);text-transform:uppercase">Alerta de stock</p>
        <p style="font-weight:800;color:${critical.length ? '#C0392B' : '#1e8449'}">${critical.length} crítico(s) · ${high.length} alto(s)</p>
      </div>
      <div style="padding:0.75rem;background:var(--color-gray-100);border-radius:var(--radius-md)">
        <p style="font-size:0.7rem;color:var(--color-gray-500);text-transform:uppercase">Efecto 10% en recompra</p>
        <p style="font-weight:800;color:#1e8449">+${data.descuento.diferencia_recompra_pct} pp</p>
      </div>
      <div style="padding:0.75rem;background:var(--color-gray-100);border-radius:var(--radius-md)">
        <p style="font-size:0.7rem;color:var(--color-gray-500);text-transform:uppercase">Clientes nuevos (${data.resumen.dias} días)</p>
        <p style="font-weight:800;color:var(--color-primary)">${clientesPorMes.reduce((sum, item) => sum + item.clientes, 0)}</p>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:1rem">
      <div>
        <p style="font-size:0.8rem;font-weight:700;color:var(--color-dark);margin-bottom:0.4rem"><i class="fa-solid fa-boxes-stacked"></i> Reposición sugerida</p>
        <table class="table" style="width:100%"><thead><tr><th>Producto</th><th>Stock</th><th>Días</th><th>Estado</th><th>Suger.</th></tr></thead><tbody>${repRows}</tbody></table>
      </div>
      <div>
        <p style="font-size:0.8rem;font-weight:700;color:var(--color-dark);margin-bottom:0.4rem"><i class="fa-solid fa-clock"></i> Horas pico</p>
        <table class="table" style="width:100%"><thead><tr><th>Día</th><th>Hora</th><th>Pedidos</th></tr></thead><tbody>${peakRows}</tbody></table>
      </div>
      <div>
        <div style="display:flex;align-items:center;gap:0.5rem;margin-bottom:0.4rem">
          <p style="font-size:0.8rem;font-weight:700;color:var(--color-dark);margin:0"><i class="fa-solid fa-bread-slice"></i> Cuánto hornear</p>
          <select id="pronosticoDia" class="form-input" style="font-size:0.75rem;padding:0.25rem 0.5rem;width:auto;margin:0">${diaOptions}</select>
        </div>
        <table class="table" style="width:100%"><thead><tr><th>Producto</th><th>Unidades</th></tr></thead><tbody>${forecastRows}</tbody></table>
      </div>
      <div>
        <p style="font-size:0.8rem;font-weight:700;color:var(--color-dark);margin-bottom:0.4rem"><i class="fa-solid fa-user-plus"></i> Nuevos clientes por mes</p>
        <table class="table" style="width:100%"><thead><tr><th>Mes</th><th>Clientes</th></tr></thead><tbody>${clientesRows}</tbody></table>
      </div>
    </div>`;

  const selectorDia = document.getElementById('pronosticoDia');
  if (selectorDia) {
    selectorDia.addEventListener('change', (event) => {
      pronosticoDiaSeleccionado = event.target.value;
      loadAnalytics();
    });
  }
}

window.loadAnalytics = loadAnalytics;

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
  loadAnalytics();
  loadDescuentos();

  showDashboardSection('overview');

  // Sprint 4: Socket.IO
  if (window.lpSocket) {
    window.lpSocket.initSocket(session.user);
    window.lpSocket.initNotifPanel();
  }

  // Exponer para window
  window._loadAdminStats = loadAdminStats;
  window._loadUsersTable = loadUsersTable;
  window._loadAnalytics = loadAnalytics;
  window._loadDashboardStats = loadDashboardStats;
  window._loadDashboardCharts = loadDashboardCharts;
  window._loadPedidosTable = loadPedidosAdmin;
  window._loadProductosAdmin = loadProductosAdmin;
}

async function loadAdminStats() {
  try {
    const data = await apiGet('/users/stats');
    if (!data.success) return;

    const { stats, ultimosUsuarios } = data;
    const elems = {
      'statTotal': stats.totalUsuarios,
      'statAdmins': stats.totalAdmins,
      'statEmpleados': stats.totalEmpleados,
      'statClientes': stats.totalClientes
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
              <option value="1" ${u.rol_id === 1 ? 'selected' : ''}>Admin</option>
              <option value="2" ${u.rol_id === 2 ? 'selected' : ''}>Empleado</option>
              <option value="3" ${u.rol_id === 3 ? 'selected' : ''}>Cliente</option>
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
      'kpiProductos': stats.totalProductos,
      'kpiClientes': stats.totalClientes,
      'kpiEmpleados': stats.totalEmpleados,
      'kpiPedidos': stats.totalPedidos,
      'kpiPendientes': stats.pedidosPendientes,
      'kpiPrep': stats.pedidosPrep,
      'kpiEntregados': stats.pedidosEntregados,
      'kpiBajoStock': stats.stockBajoCount,
      'kpiVentasHoy': `Bs. ${stats.ventasHoy}`,
      'kpiVentasMes': `Bs. ${stats.ventasMes}`,
      'kpiIngresos': `Bs. ${stats.ventasTotal}`,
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
            <td>Bs. ${parseFloat(p.total).toFixed(2)}</td>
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
            label: 'Ventas (Bs)',
            data: ventasDiarias.map(v => v.total),
            backgroundColor: 'rgba(123,79,46,0.75)',
            borderColor: '#7B4F2E',
            borderWidth: 2,
            borderRadius: 6,
          }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { callback: v => `Bs. ${v}` } } } }
      });
    }

    // Chart 2: Ventas por mes (últimos 12 meses)
    const ctxMes = document.getElementById('chartVentasMes');
    if (ctxMes) {
      const meses = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
      chartsInstances.mes = new Chart(ctxMes, {
        type: 'line',
        data: {
          labels: ventasMensuales.map(v => {
            const [y, m] = v.mes.split('-');
            return `${meses[parseInt(m) - 1]} ${y}`;
          }),
          datasets: [{
            label: 'Ingresos (Bs)',
            data: ventasMensuales.map(v => v.total),
            borderColor: '#C49A4A',
            backgroundColor: 'rgba(196,154,74,0.15)',
            fill: true,
            tension: 0.4,
            pointBackgroundColor: '#C49A4A',
            pointRadius: 4,
          }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { callback: v => `Bs. ${v}` } } } }
      });
    }

    // Chart 3: Productos más vendidos (Doughnut)
    const ctxProd = document.getElementById('chartProductos');
    if (ctxProd && productosMasVendidos.length > 0) {
      const colors = ['#7B4F2E', '#C49A4A', '#2E7D52', '#1A6FA8', '#8E44AD', '#E67E22', '#E74C3C', '#16A085'];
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

// ── Helper: subir imagen a Cloudinary vía backend ─────────────
async function uploadImagenProducto(file) {
  const s = getSession();
  const formData = new FormData();
  formData.append('imagen', file);

  const r = await fetch(`${API_BASE}/productos/upload-imagen`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${s?.token}` },
    body: formData
  });
  const data = await r.json();
  if (!data.success) throw new Error(data.message || 'Error al subir imagen');
  return data.url;
}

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
  const container = document.getElementById('productosTableBody');
  if (!container) return;
  if (!productos.length) {
    container.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:3rem;color:var(--color-gray-400)"><i class="fa-solid fa-store" style="font-size:3rem;display:block;margin-bottom:1rem"></i>Sin productos</div>';
    return;
  }

  container.innerHTML = productos.map(p => {
    const tagConfig = { 'pan-dulce': { label: '🔥 Popular', class: '' }, 'pan-salado': { label: '❤️ Favorito', class: '' }, artesanal: { label: '🌿 Artesanal', class: '' }, reposteria: { label: '⭐ Especial', class: '' } };
    const tag = tagConfig[p.categoria] || { label: '🥖 Nuevo' };
    const sinStock = p.stock === 0;

    return `
      <article class="product-card${sinStock ? ' product-out' : ''}" role="listitem" data-cat="${p.categoria}" data-name="${p.nombre.toLowerCase()}" data-id="${p.id}" style="${!p.activo ? 'opacity:0.6;filter:grayscale(0.8)' : ''}">
        <div class="product-image" style="position:relative">
          ${p.imagen ? `<img src="${p.imagen}" alt="${p.nombre}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">
                        <div style="display:none;align-items:center;justify-content:center;height:100%;font-size:3.5rem;background:rgba(123,79,46,0.05)">🥖</div>`
        : `<div style="display:flex;align-items:center;justify-content:center;height:100%;font-size:3.5rem;background:rgba(123,79,46,0.05)">🥖</div>`}
          <span class="product-tag">${tag.label}</span>
          ${sinStock ? '<div style="position:absolute;inset:0;background:rgba(0,0,0,0.4);display:flex;align-items:center;justify-content:center;border-radius:inherit"><span style="color:white;font-weight:700;font-size:0.9rem;background:rgba(231,76,60,0.9);padding:0.4rem 1rem;border-radius:999px">Sin stock</span></div>' : ''}
          ${!p.activo ? '<div style="position:absolute;inset:0;background:rgba(255,255,255,0.7);display:flex;align-items:center;justify-content:center;border-radius:inherit"><span style="color:var(--color-error);font-weight:800;font-size:1.1rem;border:2px solid var(--color-error);padding:0.5rem 1rem;transform:rotate(-15deg)">INACTIVO</span></div>' : ''}
        </div>
        <div class="product-body" style="padding-bottom:1rem">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.5rem">
            <span class="product-category">${p.categoria ? p.categoria.replace('-', ' ') : 'General'}</span>
            <span style="font-size:0.75rem;color:var(--color-gray-500);font-weight:600">ID: #${p.id}</span>
          </div>
          <h3 class="product-name">${p.nombre}</h3>
          <p class="product-desc" style="flex:1">${p.descripcion || ''}</p>
          
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:0.5rem;margin-bottom:1rem">
            <span class="product-price" style="font-size:1.1rem">Bs. ${parseFloat(p.precio).toFixed(2)}</span>
            ${getStockBadge(p.stock)}
          </div>
          
          <div style="display:grid;grid-template-columns:1fr auto;gap:0.5rem;border-top:1px solid var(--color-gray-100);padding-top:1rem">
            <button class="btn btn-outline btn-sm" onclick="editProducto(${p.id})" style="width:100%"><i class="fa-solid fa-pen"></i> Editar</button>
            <button class="btn ${p.activo ? 'btn-danger' : 'btn-primary'} btn-sm btn-icon" onclick="deleteProducto(${p.id},'${p.nombre}')" title="${p.activo ? 'Desactivar' : 'Activar'}">
              <i class="fa-solid ${p.activo ? 'fa-ban' : 'fa-check'}"></i>
            </button>
          </div>
        </div>
      </article>`;
  }).join('');
}

function getStockBadge(stock) {
  if (stock === 0) return `<span class="badge" style="background:rgba(231,76,60,0.12);color:#E74C3C"><i class="fa-solid fa-ban"></i> 0 ud.</span>`;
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
          <div><label style="font-size:0.8rem;font-weight:600;color:#555">Precio (Bs) *</label><input id="swal-precio" class="swal2-input" type="number" step="0.01" min="0" placeholder="0.00" style="margin:0.25rem 0 0"></div>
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
        <div>
          <label style="font-size:0.8rem;font-weight:600;color:#555">Imagen</label>
          <input id="swal-imagen-file" type="file" accept="image/*" class="swal2-input" style="margin:0.25rem 0 0;padding:0.35rem">
          <small style="color:#888;display:block;margin-top:0.2rem">Selecciona una imagen (JPG/PNG/WebP, máx 5 MB). Se subirá a Cloudinary.</small>
          <small id="swal-upload-status" style="color:#7B4F2E;display:none">⏳ Subiendo imagen...</small>
          <input id="swal-imagen-url" type="hidden" value="">
        </div>
      </div>`,
    confirmButtonText: 'Crear producto',
    confirmButtonColor: '#7B4F2E',
    cancelButtonText: 'Cancelar',
    showCancelButton: true,
    preConfirm: async () => {
      const nombre = document.getElementById('swal-nombre').value.trim();
      const precio = parseFloat(document.getElementById('swal-precio').value);
      if (!nombre || isNaN(precio)) { Swal.showValidationMessage('Nombre y precio son obligatorios'); return false; }
      // Subir imagen si se seleccionó
      const fileInput = document.getElementById('swal-imagen-file');
      let imagenUrl = '';
      if (fileInput && fileInput.files && fileInput.files[0]) {
        const statusEl = document.getElementById('swal-upload-status');
        if (statusEl) statusEl.style.display = 'block';
        Swal.showLoading();
        try {
          imagenUrl = await uploadImagenProducto(fileInput.files[0]);
        } catch (err) {
          Swal.showValidationMessage('Error al subir imagen: ' + err.message);
          return false;
        } finally {
          Swal.hideLoading();
          if (statusEl) statusEl.style.display = 'none';
        }
      }
      return {
        nombre,
        descripcion: document.getElementById('swal-desc').value.trim(),
        precio,
        stock: parseInt(document.getElementById('swal-stock').value) || 0,
        categoria: document.getElementById('swal-cat').value,
        imagen: imagenUrl || undefined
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
          <div><label style="font-size:0.8rem;font-weight:600;color:#555">Precio (Bs)</label><input id="swal-precio" class="swal2-input" type="number" step="0.01" value="${p.precio}" style="margin:0.25rem 0 0"></div>
          <div><label style="font-size:0.8rem;font-weight:600;color:#555">Stock</label><input id="swal-stock" class="swal2-input" type="number" value="${p.stock}" style="margin:0.25rem 0 0"></div>
        </div>
        <div><label style="font-size:0.8rem;font-weight:600;color:#555">Categoría</label>
          <select id="swal-cat" class="swal2-input" style="margin:0.25rem 0 0">
            <option value="general" ${p.categoria === 'general' ? 'selected' : ''}>General</option>
            <option value="pan-dulce" ${p.categoria === 'pan-dulce' ? 'selected' : ''}>Pan Dulce</option>
            <option value="pan-salado" ${p.categoria === 'pan-salado' ? 'selected' : ''}>Pan Salado</option>
            <option value="artesanal" ${p.categoria === 'artesanal' ? 'selected' : ''}>Artesanal</option>
            <option value="reposteria" ${p.categoria === 'reposteria' ? 'selected' : ''}>Repostería</option>
          </select>
        </div>
        <div>
          <label style="font-size:0.8rem;font-weight:600;color:#555">Cambiar imagen</label>
          ${p.imagen ? `<div style="margin:0.3rem 0;font-size:0.75rem;color:#888">Imagen actual: <a href="${p.imagen}" target="_blank" style="color:#7B4F2E">ver</a></div>` : ''}
          <input id="swal-imagen-file" type="file" accept="image/*" class="swal2-input" style="margin:0.25rem 0 0;padding:0.35rem">
          <small style="color:#888;display:block;margin-top:0.2rem">Opcional: selecciona una nueva imagen para reemplazar la actual.</small>
          <small id="swal-upload-status" style="color:#7B4F2E;display:none">⏳ Subiendo imagen...</small>
        </div>
      </div>`,
    confirmButtonText: 'Guardar cambios',
    confirmButtonColor: '#7B4F2E',
    showCancelButton: true, cancelButtonText: 'Cancelar',
    preConfirm: async () => {
      const nombre = document.getElementById('swal-nombre').value.trim();
      const precio = parseFloat(document.getElementById('swal-precio').value);
      if (!nombre || isNaN(precio)) { Swal.showValidationMessage('Nombre y precio son obligatorios'); return false; }
      // Subir nueva imagen si se seleccionó
      const fileInput = document.getElementById('swal-imagen-file');
      let imagenUrl = p.imagen || '';
      if (fileInput && fileInput.files && fileInput.files[0]) {
        const statusEl = document.getElementById('swal-upload-status');
        if (statusEl) statusEl.style.display = 'block';
        Swal.showLoading();
        try {
          imagenUrl = await uploadImagenProducto(fileInput.files[0]);
        } catch (err) {
          Swal.showValidationMessage('Error al subir imagen: ' + err.message);
          return false;
        } finally {
          Swal.hideLoading();
          if (statusEl) statusEl.style.display = 'none';
        }
      }
      return {
        nombre,
        descripcion: document.getElementById('swal-desc').value.trim(),
        precio,
        stock: parseInt(document.getElementById('swal-stock').value) || 0,
        categoria: document.getElementById('swal-cat').value,
        imagen: imagenUrl,
        activo: true
      };
    }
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
    if (fechaDesde) url += `fecha_desde=${fechaDesde}&`;
    if (fechaHasta) url += `fecha_hasta=${fechaHasta}&`;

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
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:2rem;color:var(--color-gray-400)">Sin pedidos que mostrar</td></tr>';
    return;
  }
  tbody.innerHTML = pedidos.map(p => `
    <tr id="pedido-row-${p.id}" data-pedido-id="${p.id}">
      <td><strong>#${p.id}</strong> ${p.tipo_entrega === 'retiro' ? '<span title="Retiro en tienda" style="margin-left:0.25rem">📍</span>' : ''}</td>
      <td>${p.cliente ? `<div style="font-weight:600">${p.cliente.nombre} ${p.cliente.apellido}</div><div style="font-size:0.75rem;color:var(--color-gray-500)">${p.cliente.email}</div>` : '—'}</td>
      <td>
        <ul style="margin:0;padding:0;list-style:none;font-size:0.8rem">
          ${(p.detalles || []).slice(0, 3).map(d => `<li>${d.producto?.nombre || '—'} ×${d.cantidad}</li>`).join('')}
          ${p.detalles?.length > 3 ? `<li style="color:var(--color-gray-400)">+${p.detalles.length - 3} más</li>` : ''}
        </ul>
      </td>
      <td>${formatEntregaCell(p)}</td>
      <td style="font-weight:700;color:var(--color-primary)">Bs. ${parseFloat(p.total).toFixed(2)}</td>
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
        <h3 style="font-size:1.5rem;font-weight:800;color:var(--color-primary)">Bs. ${total.toFixed(2)}</h3>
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
      : data.ventas.map(v => `<tr><td>${v.periodo}</td><td>${v.total_pedidos}</td><td style="font-weight:700;color:var(--color-primary)">Bs. ${parseFloat(v.ingresos).toFixed(2)}</td></tr>`).join('')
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
      : data.masVendidos.map((p, i) => `<tr><td>${i + 1}</td><td style="font-weight:600">${p.nombre}</td><td>${p.categoria || '—'}</td><td>Bs. ${parseFloat(p.precio || 0).toFixed(2)}</td><td>${getStockBadge(p.stock || 0)}</td><td style="text-align:center">${p.total_vendido}</td><td style="font-weight:700;color:var(--color-primary)">Bs. ${parseFloat(p.ingresos || 0).toFixed(2)}</td></tr>`).join('')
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
      : data.bajoStock.map(p => `<tr><td style="font-weight:600">${p.nombre}</td><td>${p.categoria || '—'}</td><td>Bs. ${parseFloat(p.precio).toFixed(2)}</td><td>${getStockBadge(p.stock)}</td></tr>`).join('')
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
      : data.clientes.map((c, i) => `<tr><td>${i + 1}</td><td style="font-weight:600">${c.nombre} ${c.apellido}</td><td style="font-size:0.85rem;color:var(--color-gray-500)">${c.email}</td><td>${c.telefono || '—'}</td><td style="text-align:center"><strong>${c.total_pedidos}</strong></td><td style="font-weight:700;color:var(--color-primary)">Bs. ${c.total_gastado.toFixed(2)}</td></tr>`).join('')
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

  let url = `${API_BASE}/reportes/exportar/${formato}?tipo=${tipo}`;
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
    pendiente: '<span class="badge" style="background:rgba(52,152,219,0.12);color:#1A6FA8"><i class="fa-solid fa-clock"></i> Pendiente</span>',
    aceptado: '<span class="badge" style="background:rgba(196,154,74,0.12);color:#b7770d"><i class="fa-solid fa-check"></i> Aceptado</span>',
    en_preparacion: '<span class="badge" style="background:rgba(230,126,34,0.12);color:#E67E22"><i class="fa-solid fa-fire"></i> En preparación</span>',
    listo: '<span class="badge" style="background:rgba(46,125,82,0.12);color:#2E7D52"><i class="fa-solid fa-check-double"></i> Listo</span>',
    entregado: '<span class="badge" style="background:rgba(46,125,82,0.12);color:#1e8449"><i class="fa-solid fa-circle-check"></i> Entregado</span>',
    cancelado: '<span class="badge" style="background:rgba(231,76,60,0.12);color:#E74C3C"><i class="fa-solid fa-circle-xmark"></i> Cancelado</span>',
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

  const profileName = document.getElementById('profileName');
  if (profileName) profileName.textContent = `${session.user.nombre} ${session.user.apellido || ''}`.trim();
  const profileAvatar = document.getElementById('profileAvatar');
  if (profileAvatar) profileAvatar.textContent = (session.user.nombre || 'E').charAt(0).toUpperCase();
  const profileRol = document.getElementById('profileRol');
  if (profileRol) profileRol.textContent = session.user.nombre_rol || 'Empleado';
  const profileNombre = document.getElementById('profileNombre');
  if (profileNombre) profileNombre.textContent = `${session.user.nombre} ${session.user.apellido || ''}`.trim();
  const profileEmail = document.getElementById('profileEmail');
  if (profileEmail) profileEmail.textContent = session.user.email || '—';
  const profileTelefono = document.getElementById('profileTelefono');
  if (profileTelefono) profileTelefono.textContent = session.user.telefono || 'No registrado';
  const profileFecha = document.getElementById('profileFecha');
  if (profileFecha && session.user.fecha_creacion) {
    profileFecha.textContent = new Date(session.user.fecha_creacion).toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' });
  }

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
    const hoyISO = getFechaEntregaISO('hoy');
    const pedidosOrdenados = sortPedidosPorEntrega(data.pedidos);
    const pedidosHoy = pedidosOrdenados.filter(p =>
      (p.tipo_entrega === 'delivery' && p.fecha_entrega === hoyISO) ||
      (p.tipo_entrega !== 'delivery' && new Date(p.fecha_pedido).toDateString() === hoy)
    );

    // Stats
    const setEl = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setEl('statPedidosHoy', pedidosHoy.length);
    setEl('statEnProceso', pedidosHoy.filter(p => ['aceptado', 'en_preparacion'].includes(p.estado)).length);
    setEl('statCompletados', pedidosHoy.filter(p => p.estado === 'entregado').length);
    setEl('statEnHorno', pedidosHoy.filter(p => p.estado === 'en_preparacion').length);

    // Tabla en overview
    const tbody = document.getElementById('pedidosHoyBody');
    if (tbody) {
      tbody.innerHTML = pedidosHoy.length === 0
        ? '<tr><td colspan="6" style="text-align:center;padding:2rem;color:var(--color-gray-400)">Sin pedidos hoy</td></tr>'
        : pedidosHoy.slice(0, 8).map(p => `
          <tr data-pedido-id="${p.id}">
            <td><strong>#${p.id}</strong> ${p.tipo_entrega === 'retiro' ? '<span title="Retiro en tienda" style="margin-left:0.25rem">📍</span>' : ''}</td>
            <td>${p.detalles?.slice(0, 2).map(d => `${d.producto?.nombre || '—'} ×${d.cantidad}`).join(', ') || '—'}</td>
            <td>${p.cliente ? `${p.cliente.nombre} ${p.cliente.apellido}` : '—'}</td>
            <td>${formatEntregaCell(p)}</td>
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
      tbodyAll.innerHTML = pedidosOrdenados.length === 0
        ? '<tr><td colspan="6" style="text-align:center;padding:2rem;color:var(--color-gray-400)">Sin pedidos</td></tr>'
        : pedidosOrdenados.map(p => `
          <tr data-pedido-id="${p.id}">
            <td><strong>#${p.id}</strong> ${p.tipo_entrega === 'retiro' ? '<span title="Retiro en tienda" style="margin-left:0.25rem">📍</span>' : ''}</td>
            <td>${p.detalles?.map(d => `${d.producto?.nombre || '—'} ×${d.cantidad}`).join(', ') || '—'}</td>
            <td>${p.cliente ? `${p.cliente.nombre} ${p.cliente.apellido}` : '—'}</td>
            <td>${formatEntregaCell(p)}</td>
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

async function actualizarStockEmpleado(productoId) {
  try {
    const data = await apiGet('/productos/all');
    const p = (data.productos || []).find(x => x.id === productoId);
    if (!p) { swalError('Error', 'No se encontró el producto.'); return; }

    const { value: nuevoStock, isConfirmed } = await Swal.fire({
      title: `Actualizar stock de ${p.nombre}`,
      text: `Stock actual: ${p.stock} unidades`,
      input: 'number',
      inputValue: p.stock,
      inputAttributes: { min: 0, step: 1 },
      showCancelButton: true,
      confirmButtonText: 'Guardar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#7B4F2E',
      inputValidator: (value) => {
        if (value === '' || !Number.isInteger(Number(value)) || Number(value) < 0) {
          return 'El stock debe ser un número entero mayor o igual a 0.';
        }
      }
    });

    if (!isConfirmed) return;

    const result = await apiPut(`/productos/${productoId}/stock`, { stock: Number(nuevoStock) });
    if (result.success) {
      showToast('Stock actualizado', 'success');
      if (window.loadProductosEmpleado) window.loadProductosEmpleado();
    } else {
      swalError('Error', result.message || 'No se pudo actualizar el stock.');
    }
  } catch (err) { console.error('Error actualizando stock:', err); }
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

  const userEmail = document.getElementById('userEmail');
  const userTelefono = document.getElementById('userTelefono');
  const userFecha = document.getElementById('userFecha');
  const userRol = document.getElementById('userRol');

  if (userEmail) userEmail.textContent = session.user.email;
  if (userTelefono) userTelefono.textContent = session.user.telefono || 'No registrado';
  if (userFecha) userFecha.textContent = new Date(session.user.fecha_creacion).toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' });
  if (userRol) userRol.textContent = session.user.nombre_rol;

  // Sincronizar UI de carrito inmediatamente
  cargarCarritoStorage();
  actualizarCarritoUI();

  // Descuento automático del 10% en la primera compra
  apiGet('/pedidos/descuento-primera-compra').then(data => {
    if (data.success) {
      descuentoPrimeraCompra = !!data.descuento_disponible;
      actualizarCarritoUI();
    }
  }).catch(() => {});

  // Sprint 4: cargar catálogo y pedidos reales
  loadCatalogoCliente();
  loadMisPedidos();
  window._loadMisPedidos = loadMisPedidos;
  window._loadCatalogoCliente = loadCatalogoCliente;
  window.aplicarCupon = aplicarCupon;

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

    // Sincronizar catálogo y carrito
    cargarCarritoStorage();
    actualizarCarritoUI();

    grid.innerHTML = data.productos.map(p => {
      const tagConfig = { 'pan-dulce': { label: '🔥 Popular', class: '' }, 'pan-salado': { label: '❤️ Favorito', class: '' }, artesanal: { label: '🌿 Artesanal', class: '' }, reposteria: { label: '⭐ Especial', class: '' } };
      const tag = tagConfig[p.categoria] || { label: '🥖 Nuevo' };
      const sinStock = p.stock === 0;
      const safeNombre = String(p.nombre).replace(/"/g, '&quot;');
      const safeImagen = String(p.imagen || '').replace(/"/g, '&quot;');
      return `
        <article class="product-card${sinStock ? ' product-out' : ''}" role="listitem" data-cat="${p.categoria}" data-name="${p.nombre.toLowerCase()}" data-id="${p.id}">
          <div class="product-image" style="position:relative">
            ${p.imagen ? `<img src="${p.imagen}" alt="${safeNombre}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">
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
              <span class="product-price">Bs. ${parseFloat(p.precio).toFixed(2)}</span>
              ${sinStock
          ? '<button class="btn btn-outline btn-sm" disabled><i class="fa-solid fa-ban"></i> Agotado</button>'
          : `<button class="btn btn-primary btn-sm btn-add-cart"
               data-id="${p.id}"
               data-nombre="${safeNombre}"
               data-precio="${p.precio}"
               data-imagen="${safeImagen}"
               onclick="agregarAlCarritoDataset(this)"
               id="addCart${p.id}"><i class="fa-solid fa-cart-plus"></i> Agregar</button>`
        }
            </div>
          </div>
        </article>`;
    }).join('');
  } catch (err) { console.error('Error cargando catálogo:', err); }
}

// Carrito del cliente con persistencia
let carrito = {};
let carritoTotal = 0;
let cartDeliveryMode = 'retiro';
let cartDeliveryCost = 0;
let descuentoPrimeraCompra = false;
let cuponAplicado = null;

function cargarCarritoStorage() {
  try {
    const saved = localStorage.getItem('lp_cart');
    carrito = {};
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') {
        Object.entries(parsed).forEach(([k, p]) => {
          if (p && p.id) {
            const numId = Number(p.id);
            const numPrecio = parseFloat(p.precio) || 0;
            const numCant = Math.max(1, parseInt(p.cantidad, 10) || 1);
            carrito[String(numId)] = {
              id: numId,
              nombre: String(p.nombre || 'Producto'),
              precio: numPrecio,
              cantidad: numCant,
              imagen: p.imagen || ''
            };
          }
        });
      }
    }
    carritoTotal = Object.values(carrito).reduce((s, p) => s + (p.precio * p.cantidad), 0);
  } catch (e) {
    carrito = {};
    carritoTotal = 0;
  }
}

function guardarCarritoStorage() {
  try {
    localStorage.setItem('lp_cart', JSON.stringify(carrito));
  } catch (e) {}
}

// Carga inicial de carrito
cargarCarritoStorage();

function calcularDescuentoCarrito() {
  return descuentoPrimeraCompra ? Math.round(carritoTotal * 0.10 * 100) / 100 : 0;
}

function calcularDescuentoCupon() {
  if (!cuponAplicado) return 0;
  const base = Math.max(0, carritoTotal - calcularDescuentoCarrito());
  return Math.round(base * Number(cuponAplicado.porcentaje) / 100 * 100) / 100;
}

async function aplicarCupon() {
  const input = document.getElementById('codigoCupon');
  const estado = document.getElementById('cuponEstado');
  const codigo = input?.value.trim();
  if (!codigo) {
    if (estado) { estado.textContent = 'Ingresa un código.'; estado.style.color = '#C0392B'; }
    return;
  }
  const data = await apiGet(`/descuentos/validar?codigo=${encodeURIComponent(codigo)}`);
  if (data.success && data.valido) {
    cuponAplicado = data.descuento;
    if (estado) { estado.textContent = `Cupón ${data.descuento.codigo} aplicado (${Number(data.descuento.porcentaje).toFixed(0)}%).`; estado.style.color = '#1e8449'; }
    actualizarCarritoUI();
  } else {
    cuponAplicado = null;
    if (estado) { estado.textContent = data.message || 'Código no válido.'; estado.style.color = '#C0392B'; }
    actualizarCarritoUI();
  }
}

function agregarAlCarrito(id, nombre, precio, imagen = '') {
  if (id && typeof id === 'object' && id.dataset) {
    return agregarAlCarritoDataset(id);
  }
  cargarCarritoStorage();
  const key = String(id);
  const numId = Number(id);
  const numPrecio = parseFloat(precio) || 0;
  if (!carrito[key]) {
    carrito[key] = {
      id: numId,
      nombre: String(nombre || 'Producto'),
      precio: numPrecio,
      cantidad: 0,
      imagen: imagen || ''
    };
  }
  carrito[key].cantidad = (parseInt(carrito[key].cantidad, 10) || 0) + 1;
  carrito[key].precio = numPrecio;
  carritoTotal = Object.values(carrito).reduce((s, p) => s + (p.precio * p.cantidad), 0);
  guardarCarritoStorage();
  showToast(`🛒 ${nombre || 'Producto'} agregado al carrito`, 'success');
  actualizarCarritoUI();
}

function agregarAlCarritoDataset(btn) {
  if (!btn) return;
  const id = btn.dataset.id;
  const nombre = btn.dataset.nombre;
  const precio = btn.dataset.precio;
  const imagen = btn.dataset.imagen;
  agregarAlCarrito(id, nombre, precio, imagen);
}

function updateCartQuantity(id, delta) {
  cargarCarritoStorage();
  const key = String(id);
  if (carrito[key]) {
    carrito[key].cantidad = (parseInt(carrito[key].cantidad, 10) || 0) + delta;
    if (carrito[key].cantidad <= 0) {
      delete carrito[key];
    }
    carritoTotal = Object.values(carrito).reduce((s, p) => s + (p.precio * p.cantidad), 0);
    guardarCarritoStorage();
    actualizarCarritoUI();
  }
}

function removeCartItem(id) {
  cargarCarritoStorage();
  const key = String(id);
  if (carrito[key]) {
    delete carrito[key];
    carritoTotal = Object.values(carrito).reduce((s, p) => s + (p.precio * p.cantidad), 0);
    guardarCarritoStorage();
    actualizarCarritoUI();
  }
}

function actualizarCarritoUI() {
  const count = Object.values(carrito).reduce((s, p) => s + (parseInt(p.cantidad, 10) || 0), 0);
  const badge = document.getElementById('cartBadge');
  const headerCount = document.getElementById('cartHeaderCount');

  if (badge) {
    badge.textContent = count;
    badge.style.display = count > 0 ? 'flex' : 'none';
  }
  if (headerCount) {
    headerCount.textContent = `(${count})`;
  }

  const subtotal1 = document.getElementById('cartSubtotal1');
  const total1 = document.getElementById('carritoTotal1');
  const subtotal2 = document.getElementById('cartSubtotal2');
  const shippingEl = document.getElementById('cartShipping');
  const total2 = document.getElementById('carritoTotal2');
  const ahorro1 = document.getElementById('cartAhorro1');
  const descuento2 = document.getElementById('cartDescuento2');
  const cupon2 = document.getElementById('cartCupon2');

  const descuento = calcularDescuentoCarrito();
  const descuentoCupon = calcularDescuentoCupon();
  if (subtotal1) subtotal1.textContent = `Bs. ${carritoTotal.toFixed(2)}`;
  if (ahorro1) ahorro1.textContent = `Bs. ${(descuento + descuentoCupon).toFixed(2)}`;
  if (total1) total1.textContent = `Bs. ${(carritoTotal - descuento - descuentoCupon).toFixed(2)}`;
  if (subtotal2) subtotal2.textContent = `Bs. ${carritoTotal.toFixed(2)}`;
  if (descuento2) descuento2.textContent = `Bs. ${descuento.toFixed(2)}`;
  if (cupon2) cupon2.textContent = `Bs. ${descuentoCupon.toFixed(2)}`;

  const finalTotal = Math.max(0, carritoTotal - descuento - descuentoCupon + cartDeliveryCost);
  if (shippingEl) shippingEl.textContent = cartDeliveryCost === 0 ? 'Gratis' : `Bs. ${cartDeliveryCost.toFixed(2)}`;
  if (total2) total2.textContent = `Bs. ${finalTotal.toFixed(2)}`;

  renderCarritoItems();
}

function renderCarritoItems() {
  const lista = document.getElementById('carritoItems');
  if (!lista) return;
  const items = Object.values(carrito);
  if (!items.length) {
    lista.innerHTML = '<p style="text-align:center;color:var(--color-gray-400);padding:2rem">Tu carrito está vacío</p>';
    return;
  }

  lista.innerHTML = items.map(item => {
    const unitPrice = parseFloat(item.precio) || 0;
    const qty = parseInt(item.cantidad, 10) || 1;
    const itemSubtotal = unitPrice * qty;
    return `
    <div style="display:flex;align-items:center;padding:1rem 0;border-bottom:1px solid var(--color-gray-100)">
      ${item.imagen
      ? `<img src="${item.imagen}" style="width:50px;height:50px;object-fit:cover;border-radius:var(--radius-sm);margin-right:1rem;background:var(--color-gray-100)">`
      : `<div style="width:50px;height:50px;background:var(--color-gray-100);border-radius:var(--radius-sm);margin-right:1rem;display:flex;align-items:center;justify-content:center;font-size:1.5rem">🥖</div>`}
      
      <div style="flex:1">
        <p style="font-weight:600;font-size:0.9rem;margin:0;color:var(--color-dark)">${item.nombre}</p>
        <p style="font-size:0.8rem;color:var(--color-primary);font-weight:700;margin:0.2rem 0">Bs. ${unitPrice.toFixed(2)}</p>
      </div>
      
      <div style="display:flex;flex-direction:column;align-items:flex-end;gap:0.5rem">
        <div class="qty-selector">
          <button class="qty-btn" type="button" onclick="updateCartQuantity(${item.id}, -1)"><i class="fa-solid fa-minus" style="font-size:0.7rem"></i></button>
          <span class="qty-input">${qty}</span>
          <button class="qty-btn" type="button" onclick="updateCartQuantity(${item.id}, 1)"><i class="fa-solid fa-plus" style="font-size:0.7rem"></i></button>
        </div>
        <div style="display:flex;align-items:center;gap:0.75rem">
          <span style="font-weight:700;font-size:0.9rem;color:var(--color-dark)">Bs. ${itemSubtotal.toFixed(2)}</span>
          <button type="button" onclick="removeCartItem(${item.id})" style="border:none;background:none;color:var(--color-error);cursor:pointer;padding:0.25rem"><i class="fa-solid fa-trash-can"></i></button>
        </div>
      </div>
    </div>`;
  }).join('');
}

// Lógica de Drawer (Pasos)
function openCartDrawer() {
  const drawer = document.getElementById('cartDrawer');
  const overlay = document.getElementById('cartOverlay');
  cargarCarritoStorage();
  actualizarCarritoUI();
  if (drawer) drawer.classList.add('open');
  if (overlay) overlay.classList.add('active');
}

function closeCartDrawer() {
  const drawer = document.getElementById('cartDrawer');
  const overlay = document.getElementById('cartOverlay');
  if (drawer) drawer.classList.remove('open');
  if (overlay) overlay.classList.remove('active');
  // Resetear a paso 1 al cerrar opcionalmente:
  setTimeout(() => goToCartStep(1), 250);
}

function goToCartStep(step) {
  cargarCarritoStorage();
  const items = Object.values(carrito);
  if (items.length === 0 && step > 1) {
    showToast('Tu carrito está vacío', 'warning');
    return;
  }

  document.querySelectorAll('.cart-step').forEach(el => el.classList.remove('active'));
  const target = document.getElementById(`cartStep${step}`);
  if (target) target.classList.add('active');

  if (step === 3) {
    const session = getSession();
    if (session && session.user) {
      const nombreInput = document.getElementById('cartNombre');
      const telInput = document.getElementById('cartTelefono');
      if (nombreInput) nombreInput.value = `${session.user.nombre} ${session.user.apellido || ''}`;
      if (telInput) telInput.value = session.user.telefono || '';
    }
    const direccionGroup = document.getElementById('cartDireccionGroup');
    if (direccionGroup) {
      direccionGroup.style.display = cartDeliveryMode === 'delivery' ? 'block' : 'none';
    }
  }
}

function setDeliveryMode(mode) {
  cartDeliveryMode = mode;
  document.querySelectorAll('.delivery-tab').forEach(el => el.classList.remove('active'));

  const tabRetiro = document.getElementById('tabRetiro');
  const tabDelivery = document.getElementById('tabDelivery');
  const opcionesRetiro = document.getElementById('retiroOptions');
  const opcionesDelivery = document.getElementById('deliveryOptions');
  const direccionGroup = document.getElementById('cartDireccionGroup');

  if (mode === 'retiro') {
    if (tabRetiro) tabRetiro.classList.add('active');
    if (opcionesRetiro) opcionesRetiro.style.display = 'block';
    if (opcionesDelivery) opcionesDelivery.style.display = 'none';
    if (direccionGroup) direccionGroup.style.display = 'none';
    cartDeliveryCost = 0;
  } else {
    if (tabDelivery) tabDelivery.classList.add('active');
    if (opcionesRetiro) opcionesRetiro.style.display = 'none';
    if (opcionesDelivery) opcionesDelivery.style.display = 'block';
    if (direccionGroup) direccionGroup.style.display = 'block';
    cartDeliveryCost = 10.00; // Costo fijo por ahora
  }
  actualizarCarritoUI();
}

async function obtenerUbicacionGPS() {
  const statusEl = document.getElementById('gpsStatusText');
  const inputEl = document.getElementById('cartDireccion');
  if (!navigator.geolocation) {
    showToast('La geolocalización no está soportada en tu dispositivo', 'warning');
    return;
  }
  if (statusEl) statusEl.textContent = '📍 Obteniendo tu ubicación GPS...';

  navigator.geolocation.getCurrentPosition(
    async (position) => {
      const { latitude, longitude } = position.coords;
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`);
        const data = await res.json();
        const address = data.display_name || `Ubicación GPS: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
        if (inputEl) inputEl.value = address;
        if (statusEl) statusEl.textContent = `✅ Ubicación obtenida (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`;
      } catch (err) {
        if (inputEl) inputEl.value = `Ubicación GPS (${latitude.toFixed(5)}, ${longitude.toFixed(5)})`;
        if (statusEl) statusEl.textContent = `✅ Coordenadas: ${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
      }
    },
    (error) => {
      console.warn('Error al obtener ubicación:', error);
      if (statusEl) statusEl.textContent = '❌ No se pudo obtener la ubicación. Ingrésala manualmente.';
      showToast('Por favor escribe tu dirección de entrega manualmente.', 'info');
    },
    { enableHighAccuracy: true, timeout: 10000 }
  );
}

window.obtenerUbicacionGPS = obtenerUbicacionGPS;

// ── Helpers de agendamiento de entrega ─────────────────────────
const HORA_ENTREGA_LABELS = {
  '08-09': 'De 08:00 AM a 09:00 AM',
  '09-10': 'De 09:00 AM a 10:00 AM',
  '10-11': 'De 10:00 AM a 11:00 AM',
  '11-12': 'De 11:00 AM a 12:00 PM',
  '15-16': 'De 03:00 PM a 04:00 PM',
  '16-17': 'De 04:00 PM a 05:00 PM',
};

function getFechaEntregaISO(valor) {
  const hoy = new Date();
  const f = new Date(hoy);
  if (valor === 'manana') f.setDate(hoy.getDate() + 1);
  else if (valor === 'pasado') f.setDate(hoy.getDate() + 2);
  const dd = String(f.getDate()).padStart(2, '0');
  const mm = String(f.getMonth() + 1).padStart(2, '0');
  return `${f.getFullYear()}-${mm}-${dd}`;
}

function formatFechaEntrega(iso) {
  if (!iso) return null;
  const d = new Date(iso + 'T00:00:00');
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function formatHoraEntrega(slot) {
  if (!slot) return null;
  return HORA_ENTREGA_LABELS[slot] || slot;
}

function formatEntregaCell(p) {
  if (p.tipo_entrega === 'delivery') {
    const fecha = formatFechaEntrega(p.fecha_entrega);
    const hora = formatHoraEntrega(p.hora_entrega);
    const txt = [fecha, hora].filter(Boolean).join(' ');
    return `<div style="font-size:0.75rem;line-height:1.4">🛵 ${txt || 'Delivery programado'}</div>`;
  }
  return '<div style="font-size:0.75rem">📍 Retiro en tienda</div>';
}

function getEntregaSortKey(p) {
  if (p.tipo_entrega === 'delivery' && p.fecha_entrega) {
    const base = new Date(p.fecha_entrega + 'T00:00:00').getTime();
    const slotStart = (p.hora_entrega || '').split('-')[0];
    const hour = parseInt(slotStart, 10);
    return base + (isNaN(hour) ? 0 : hour * 3600000);
  }
  return Number.MAX_SAFE_INTEGER;
}

function sortPedidosPorEntrega(lista) {
  return [...lista].sort((a, b) => {
    const ka = getEntregaSortKey(a);
    const kb = getEntregaSortKey(b);
    if (ka !== kb) return ka - kb;
    return new Date(b.fecha_pedido) - new Date(a.fecha_pedido);
  });
}

async function realizarPedido() {
  const items = Object.values(carrito);
  if (!items.length) { showToast('Tu carrito está vacío', 'warning'); return; }

  const descuento = calcularDescuentoCarrito();
  const descuentoCupon = calcularDescuentoCupon();
  const totalFinal = carritoTotal - descuento - descuentoCupon + cartDeliveryCost;

  // Recopilar extras
  const notas = document.getElementById('notasPedido')?.value || '';
  const metodoPago = document.getElementById('metodoPago')?.value || 'Efectivo';
  const direccionInput = document.getElementById('cartDireccion')?.value || '';

  let fechaEntrega = null;
  let horaEntrega = null;
  let direccionEntrega = null;
  if (cartDeliveryMode === 'delivery') {
    const dDate = document.getElementById('deliveryDate')?.value;
    const dTime = document.getElementById('deliveryTime')?.value;
    if (!direccionInput.trim()) {
      showToast('Por favor ingresa o selecciona tu ubicación de entrega', 'warning');
      document.getElementById('cartDireccion')?.focus();
      return;
    }
    fechaEntrega = getFechaEntregaISO(dDate || 'hoy');
    horaEntrega = dTime;
    direccionEntrega = direccionInput.trim();
  }

  const finalNotas = notas;

  // Cerramos el carrito antes de mostrar la confirmación
  if (typeof closeCartDrawer === 'function') closeCartDrawer();

  const confirmed = await swalConfirm(
    '¿Confirmar pedido?',
    `Total: Bs. ${totalFinal.toFixed(2)} — ${items.length} producto(s) (${cartDeliveryMode === 'delivery' ? 'Delivery' : 'Retiro'})`,
    '✅ Confirmar'
  );
  if (!confirmed) {
    const drawer = document.getElementById('cartDrawer');
    if (drawer) drawer.classList.add('open');
    return;
  }

  const data = await apiPost('/pedidos', {
    items: items.map(i => ({ producto_id: i.id, cantidad: i.cantidad })),
    notas: finalNotas,
    metodo_pago: metodoPago,
    tipo_entrega: cartDeliveryMode,
    fecha_entrega: fechaEntrega,
    hora_entrega: horaEntrega,
    direccion: direccionEntrega,
    codigo_descuento: cuponAplicado ? cuponAplicado.codigo : null
  });

  if (data.success) {
    carrito = {};
    carritoTotal = 0;
    guardarCarritoStorage();
    descuentoPrimeraCompra = false;
    cuponAplicado = null;
    const codigoInput = document.getElementById('codigoCupon');
    const cuponEstado = document.getElementById('cuponEstado');
    if (codigoInput) codigoInput.value = '';
    if (cuponEstado) cuponEstado.textContent = '';
    actualizarCarritoUI();
    closeCartDrawer();

    if (metodoPago === 'Código QR' && window.Swal) {
      await Swal.fire({
        title: '¡Pedido registrado!',
        html: `
          <p style="font-size:0.9rem;margin-bottom:0.75rem;color:var(--color-dark,#2D2420)">
            Tu pedido <strong>#${data.pedido.id}</strong> ha sido registrado.<br>Escanea el código QR a continuación para realizar el pago:
          </p>
          <img src="/img/qr_pago.png" alt="Código QR Yape" style="max-width:230px;width:100%;border-radius:12px;box-shadow:0 4px 14px rgba(0,0,0,0.15);margin:0 auto 0.75rem;display:block">
          <p style="font-size:0.85rem;color:var(--color-dark);margin:0">Titular: <strong>Isaias Edmundo -- Armella</strong></p>
          <p style="font-size:0.85rem;color:var(--color-primary);font-weight:700;margin-top:0.35rem">Total a pagar: Bs. ${totalFinal.toFixed(2)}</p>
        `,
        confirmButtonColor: '#7B4F2E',
        confirmButtonText: '✅ Realicé el pago / Ir al seguimiento'
      });
    } else {
      await swalSuccess('¡Pedido confirmado!', `Tu pedido #${data.pedido.id} ha sido registrado. Te redirigiremos al detalle y seguimiento de tu compra.`);
    }

    await loadMisPedidos();
    verDetallePedido(data.pedido.id);
  } else {
    swalError('Error al realizar pedido', data.message);
  }
}

let _misPedidosCache = [];

async function verDetallePedido(pedidoId) {
  window._currentViewingPedidoId = pedidoId;
  let pedido = _misPedidosCache.find(p => p.id == pedidoId);
  if (!pedido) {
    const singleData = await apiGet(`/pedidos/${pedidoId}`);
    if (singleData && singleData.success && singleData.pedido) {
      pedido = singleData.pedido;
    } else {
      const data = await apiGet('/pedidos/mis-pedidos');
      if (data && data.success && data.pedidos) {
        _misPedidosCache = data.pedidos;
        pedido = _misPedidosCache.find(p => p.id == pedidoId);
      }
    }
  }
  if (!pedido) {
    showToast('No se encontró el detalle del pedido', 'error');
    return;
  }

  // 1. Título e ID
  const detailPedidoId = document.getElementById('detailPedidoId');
  const detailCardId = document.getElementById('detailCardId');
  if (detailPedidoId) detailPedidoId.textContent = pedido.id;
  if (detailCardId) detailCardId.textContent = `#${pedido.id}`;

  // 2. Stepper status calculation
  const stepperFill = document.getElementById('stepperFill');
  const step1 = document.getElementById('step1');
  const step2 = document.getElementById('step2');
  const step3 = document.getElementById('step3');
  const step4 = document.getElementById('step4');

  if (step1 && step2 && step3 && step4) {
    [step1, step2, step3, step4].forEach(s => {
      s.classList.remove('active', 'completed');
    });

    const estado = (pedido.estado || '').toLowerCase();
    let stepLevel = 1;

    if (estado === 'pendiente') {
      stepLevel = 1;
    } else if (estado === 'aceptado' || estado === 'en_preparacion') {
      stepLevel = 2;
    } else if (estado === 'listo' || estado === 'en_camino') {
      stepLevel = 3;
    } else if (estado === 'entregado') {
      stepLevel = 4;
    } else if (estado === 'cancelado') {
      stepLevel = 0;
    }

    if (stepLevel === 1) {
      step1.classList.add('active');
      if (stepperFill) stepperFill.style.width = '0%';
    } else if (stepLevel === 2) {
      step1.classList.add('completed');
      step2.classList.add('active');
      if (stepperFill) stepperFill.style.width = '33.33%';
    } else if (stepLevel === 3) {
      step1.classList.add('completed');
      step2.classList.add('completed');
      step3.classList.add('active');
      if (stepperFill) stepperFill.style.width = '66.66%';
    } else if (stepLevel === 4) {
      step1.classList.add('completed');
      step2.classList.add('completed');
      step3.classList.add('completed');
      step4.classList.add('completed', 'active');
      if (stepperFill) stepperFill.style.width = '100%';
    } else {
      if (stepperFill) stepperFill.style.width = '0%';
    }
  }

  // 3. Products list
  const productosList = document.getElementById('detailProductosList');
  const itemsCount = document.getElementById('detailItemsCount');
  const detalles = pedido.detalles || [];

  if (itemsCount) {
    const totalCant = detalles.reduce((acc, d) => acc + d.cantidad, 0);
    itemsCount.textContent = `(${totalCant} producto${totalCant !== 1 ? 's' : ''})`;
  }

  if (productosList) {
    productosList.innerHTML = detalles.map(d => {
      const prod = d.producto || {};
      const img = prod.imagen || '';
      const nombre = prod.nombre || 'Producto';
      const precioUnit = parseFloat(d.precio_unitario || prod.precio || 0).toFixed(2);
      const cant = d.cantidad;
      const subtotal = parseFloat(d.subtotal || (precioUnit * cant)).toFixed(2);

      return `
        <div style="display:flex;align-items:center;padding:0.75rem;background:var(--color-gray-50, #F9FAFB);border:1px solid var(--color-gray-200, #E5E7EB);border-radius:var(--radius-md, 8px)">
          ${img ? `<img src="${img}" alt="${nombre}" style="width:60px;height:60px;object-fit:cover;border-radius:var(--radius-sm, 6px);margin-right:1rem;background:white;border:1px solid var(--color-gray-200)">`
          : `<div style="width:60px;height:60px;background:var(--color-gray-200);border-radius:var(--radius-sm, 6px);margin-right:1rem;display:flex;align-items:center;justify-content:center;font-size:1.75rem">🥖</div>`}
          <div style="flex:1">
            <h4 style="margin:0 0 0.25rem;font-size:0.9rem;color:var(--color-dark);font-weight:600">${nombre}</h4>
            <p style="margin:0;font-size:0.8rem;color:var(--color-gray-500)">
              Precio: <strong style="color:var(--color-dark)">Bs. ${precioUnit}</strong> &nbsp;|&nbsp; Cantidad: <strong style="color:var(--color-dark)">${cant} u.</strong>
            </p>
          </div>
          <div style="text-align:right">
            <span style="font-weight:800;font-size:0.95rem;color:var(--color-primary)">Bs. ${subtotal}</span>
          </div>
        </div>`;
    }).join('');
  }

  // 4. Details cards
  const fechaPed = new Date(pedido.fecha_pedido);
  const detailFechaSol = document.getElementById('detailFechaSolicitud');
  if (detailFechaSol) {
    detailFechaSol.textContent = fechaPed.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  let fechaEntrega = fechaPed.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
  let horaEntrega = 'Lo antes posible (08:00 AM - 10:00 AM)';
  let notasLimpia = pedido.notas || '';
  const esDelivery = pedido.tipo_entrega === 'delivery';

  if (esDelivery) {
    if (pedido.fecha_entrega) {
      fechaEntrega = formatFechaEntrega(pedido.fecha_entrega) || fechaEntrega;
    } else if (notasLimpia.includes('[Delivery:')) {
      const match = notasLimpia.match(/\[Delivery:\s*([^\s]+)\s*([^\]]+)\]/);
      if (match) {
        const dDate = match[1];
        fechaEntrega = dDate === 'hoy' ? 'Hoy' : dDate === 'manana' ? 'Mañana' : dDate;
      }
    }
    if (pedido.hora_entrega) {
      horaEntrega = formatHoraEntrega(pedido.hora_entrega) || horaEntrega;
    } else if (notasLimpia.includes('[Delivery:')) {
      const match = notasLimpia.match(/\[Delivery:\s*([^\s]+)\s*([^\]]+)\]/);
      if (match) {
        horaEntrega = `De ${match[2].replace('-', ':00 AM a ')}:00 PM`;
      }
    }
  }

  const detailFechaEnt = document.getElementById('detailFechaEntrega');
  const detailHoraEnt = document.getElementById('detailHoraEntrega');
  const detailTipoEnt = document.getElementById('detailTipoEntrega');
  const detailDireccion = document.getElementById('detailDireccion');

  if (detailFechaEnt) detailFechaEnt.textContent = fechaEntrega;
  if (detailHoraEnt) detailHoraEnt.textContent = horaEntrega;

  if (detailTipoEnt) detailTipoEnt.textContent = esDelivery ? 'DELIVERY' : 'RETIRO EN SUCURSAL';
  if (detailDireccion) {
    if (esDelivery) {
      const dir = (pedido.direccion || '').trim();
      let ubicacionTexto = dir || 'Dirección no especificada';
      if (!dir && pedido.notas && pedido.notas.includes('Ubicación:')) {
        const parts = pedido.notas.split('Ubicación:');
        if (parts[1]) ubicacionTexto = parts[1].split(']')[0].trim();
      }
      detailDireccion.textContent = ubicacionTexto !== 'Dirección no especificada'
        ? ubicacionTexto
        : 'Mercado Central, 2da Planta — Yacuiba';
    } else {
      detailDireccion.textContent = 'Mercado Central, Segunda Planta — LA PREFERIDA CENTRO';
    }
  }

  // 5. Payment info & totals
  const metodo = (pedido.metodo_pago || 'Efectivo').toUpperCase();
  const detailMetodoPago = document.getElementById('detailMetodoPago');
  if (detailMetodoPago) detailMetodoPago.textContent = metodo;

  const pagoIconEl = document.getElementById('detailPagoIcon');
  if (pagoIconEl) {
    let iconClass = 'fa-money-bill-1';
    if (metodo.includes('QR')) iconClass = 'fa-qrcode';
    else if (metodo.includes('TARJETA')) iconClass = 'fa-credit-card';
    else if (metodo.includes('TRANSFERENCIA')) iconClass = 'fa-building-columns';
    pagoIconEl.innerHTML = `<i class="fa-solid ${iconClass}"></i>`;
  }

  const detailQrContainer = document.getElementById('detailQrContainer');
  if (detailQrContainer) {
    detailQrContainer.style.display = metodo.includes('QR') ? 'block' : 'none';
  }

  const subtotalProdSum = detalles.reduce((sum, d) => sum + parseFloat(d.subtotal || 0), 0);
  const costoEnvioVal = esDelivery ? 10.00 : 0.00;
  const totalVal = parseFloat(pedido.total || (subtotalProdSum + costoEnvioVal));

  const detailPagoMonto = document.getElementById('detailPagoMonto');
  const detailResumenSubtotal = document.getElementById('detailResumenSubtotal');
  const detailResumenEnvio = document.getElementById('detailResumenEnvio');
  const detailResumenTotal = document.getElementById('detailResumenTotal');

  if (detailPagoMonto) detailPagoMonto.textContent = `Bs. ${totalVal.toFixed(2)}`;
  if (detailResumenSubtotal) detailResumenSubtotal.textContent = `Bs. ${subtotalProdSum.toFixed(2)}`;
  if (detailResumenEnvio) detailResumenEnvio.textContent = costoEnvioVal === 0 ? 'Gratis' : `Bs. ${costoEnvioVal.toFixed(2)}`;
  if (detailResumenTotal) detailResumenTotal.textContent = `Bs. ${totalVal.toFixed(2)}`;

  showDashboardSection('pedido-detalle');
}

window.verDetallePedido = verDetallePedido;

async function loadMisPedidos() {
  try {
    const data = await apiGet('/pedidos/mis-pedidos');
    if (!data.success) return;

    _misPedidosCache = data.pedidos || [];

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
          <div style="display:flex;align-items:center;gap:0.5rem;flex-wrap:wrap">
            <span class="pedido-estado-badge" style="background:var(--color-success-light);color:#1e8449">📍 ${p.tipo_entrega === 'retiro' ? 'Retiro en tienda' : p.tipo_entrega || 'Retiro'}</span>
            <span class="pedido-estado-badge">${getEstadoBadgeHtml(p.estado)}</span>
          </div>
        </div>
        <div class="card-body">
          <!-- Barra de progreso -->
          ${getPedidoProgress(p.estado)}
          <ul style="margin:1rem 0;padding:0;list-style:none;display:grid;gap:0.5rem">
            ${(p.detalles || []).map(d => `
              <li style="display:flex;justify-content:space-between;font-size:0.875rem;padding:0.5rem;background:var(--color-gray-100);border-radius:8px">
                <span>${d.producto?.nombre || '—'} × ${d.cantidad}</span>
                <span style="font-weight:600;color:var(--color-primary)">Bs. ${parseFloat(d.subtotal).toFixed(2)}</span>
              </li>`).join('')}
          </ul>
          <div style="display:flex;justify-content:space-between;align-items:center;padding-top:0.75rem;border-top:1px solid var(--color-gray-100)">
            <span style="font-size:0.82rem;color:var(--color-gray-500)">${new Date(p.fecha_pedido).toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
            <span style="font-weight:800;font-size:1.1rem;color:var(--color-primary)">Total: Bs. ${parseFloat(p.total).toFixed(2)}</span>
          </div>
          <div style="display:flex;align-items:center;gap:0.5rem;margin-top:0.75rem;flex-wrap:wrap">
            <button class="btn btn-primary btn-sm" onclick="verDetallePedido(${p.id})">
              <i class="fa-solid fa-route"></i> Rastrear / Ver Detalle
            </button>
            ${p.estado === 'pendiente' ? `<button class="btn btn-danger btn-sm" onclick="cancelarPedidoCliente(${p.id})"><i class="fa-solid fa-xmark"></i> Cancelar pedido</button>` : ''}
          </div>
        </div>
      </div>`).join('');
  } catch (err) { console.error('Error cargando mis pedidos:', err); }
}

function getPedidoProgress(estado) {
  const steps = ['pendiente', 'aceptado', 'en_preparacion', 'listo', 'entregado'];
  const icons = ['fa-clock', 'fa-check', 'fa-fire', 'fa-check-double', 'fa-circle-check'];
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
          <span style="font-size:0.6rem;margin-top:0.3rem;color:${color};font-weight:${active ? '700' : '400'};text-align:center">${labels[i]}</span>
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
  const loginBtn = document.getElementById('navLoginBtn');
  const registerBtn = document.getElementById('navRegisterBtn');
  const dashboardBtn = document.getElementById('navDashboardBtn');

  if (session) {
    if (loginBtn) loginBtn.style.display = 'none';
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
  const navLinks = document.getElementById('navLinks');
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

  // Load home products
  initHomeProducts(observer);
}

async function initHomeProducts(observer) {
  const container = document.getElementById('homeProductsGrid');
  if (!container) return; // Only run if on index.html

  try {
    const res = await fetch(`${API_BASE}/productos`);
    const data = await res.json();
    if (!data.success) return;

    const productos = data.productos.filter(p => p.activo);
    const session = getSession();

    container.innerHTML = productos.map(p => {
      const tagConfig = { 'pan-dulce': { label: '🔥 Popular', icon: 'fa-fire' }, 'pan-salado': { label: '❤️ Favorito', icon: 'fa-heart' }, artesanal: { label: '🌿 Artesanal', icon: 'fa-leaf' }, reposteria: { label: '⭐ Especial', icon: 'fa-star' } };
      const tag = tagConfig[p.categoria] || { label: '🥖 Nuevo', icon: 'fa-bread-slice' };
      const safeNombre = String(p.nombre).replace(/"/g, '&quot;');
      const safeImagen = String(p.imagen || '').replace(/"/g, '&quot;');

      let btnHtml = '';
      if (session && session.user && session.user.rol_id === 3) {
        btnHtml = `<button class="btn btn-primary btn-sm btn-add-cart"
          data-id="${p.id}"
          data-nombre="${safeNombre}"
          data-precio="${p.precio}"
          data-imagen="${safeImagen}"
          onclick="agregarAlCarritoHome(this)">
          <i class="fa-solid fa-cart-plus"></i> Pedir producto
        </button>`;
      } else if (session) {
        btnHtml = `<a href="${getRoleRoute(session.user.rol_id)}" class="btn btn-primary btn-sm">
          <i class="fa-solid fa-gauge"></i> Ir a mi panel
        </a>`;
      } else {
        btnHtml = `<button class="btn btn-primary btn-sm" onclick="Swal.fire({
          title: '¡Casi listo!',
          text: 'Para agregar productos a tu carrito debes iniciar sesión o crear una cuenta. ¡Toma solo unos segundos!',
          icon: 'info',
          showCancelButton: true,
          confirmButtonColor: '#7B4F2E',
          confirmButtonText: 'Registrarme',
          cancelButtonText: 'Cancelar'
        }).then(res => { if(res.isConfirmed) window.location.href='/register.html'; })">
          <i class="fa-solid fa-cart-plus"></i> Agregar al carrito
        </button>`;
      }

      return `
      <article class="product-card" role="listitem">
        <div class="product-image" style="position:relative">
          ${p.imagen ? '<img src="' + p.imagen + '" alt="' + safeNombre + '" loading="lazy" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'flex\'" /><div style="display:none;background:#f5f5f5;height:100%;align-items:center;justify-content:center;font-size:3rem;min-height:200px">🥖</div>' : '<div style="background:#f5f5f5;height:100%;display:flex;align-items:center;justify-content:center;font-size:3rem;min-height:200px">🥖</div>'}
          <span class="product-tag"><i class="fa-solid ${tag.icon}"></i> ${tag.label}</span>
        </div>
        <div class="product-body">
          <span class="product-category"><i class="fa-solid fa-bread-slice"></i> ${p.categoria ? p.categoria.replace('-', ' ') : 'General'}</span>
          <h3 class="product-name">${p.nombre}</h3>
          <p class="product-desc">${p.descripcion || ''}</p>
          <div class="product-footer">
            <span class="product-price">Bs. ${parseFloat(p.precio).toFixed(2)}</span>
            ${btnHtml}
          </div>
        </div>
      </article>`;
    }).join('');

    // Re-observe the new cards for scroll reveal
    if (observer) {
      document.querySelectorAll('#homeProductsGrid .product-card').forEach(el => {
        el.style.opacity = '0';
        observer.observe(el);
      });
    }
  } catch (err) {
    console.error('Error fetching home products:', err);
    container.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:2rem;color:var(--color-error)">No se pudieron cargar los productos.</div>';
  }
}

function agregarAlCarritoHome(btn) {
  if (!btn) return;
  const id = btn.dataset.id;
  const nombre = btn.dataset.nombre;
  const precio = btn.dataset.precio;
  const imagen = btn.dataset.imagen;
  cargarCarritoStorage();
  agregarAlCarrito(id, nombre, precio, imagen);
  if (window.Swal) {
    Swal.fire({
      title: '¡Producto agregado!',
      html: `<p style="font-size:0.95rem;color:var(--color-dark,#2D2420);margin-bottom:0.5rem">Agregaste <strong>${nombre}</strong> a tu pedido.</p>`,
      icon: 'success',
      showCancelButton: true,
      confirmButtonColor: '#7B4F2E',
      confirmButtonText: '🛒 Ir a mi pedido',
      cancelButtonText: 'Seguir mirando'
    }).then(res => {
      if (res.isConfirmed) {
        window.location.href = '/dashboard-cliente.html?openCart=true';
      }
    });
  }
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
  swalConfirm,
  openCartDrawer,
  closeCartDrawer,
  agregarAlCarrito,
  realizarPedido
};

// Exponer directamente para onclick en HTML
window.changeUserRole = changeUserRole;
window.deleteUser = deleteUser;
window.showToast = showToast;
window._loadAdminStats = loadAdminStats;
window._loadUsersTable = loadUsersTable;
window._loadDashboardStats = loadDashboardStats;
window._loadDashboardCharts = loadDashboardCharts;
window._loadPedidosTable = loadPedidosAdmin;
window.editProducto = editProducto;
window.deleteProducto = deleteProducto;
window.showCrearProductoModal = showCrearProductoModal;
window.cambiarEstadoPedido = cambiarEstadoPedido;
window.cambiarEstadoPedidoEmpleado = cambiarEstadoPedidoEmpleado;
window.agregarAlCarrito = agregarAlCarrito;
window.agregarAlCarritoDataset = agregarAlCarritoDataset;
window.agregarAlCarritoHome = agregarAlCarritoHome;
window.openCartDrawer = openCartDrawer;
window.closeCartDrawer = closeCartDrawer;
window.goToCartStep = goToCartStep;
window.setDeliveryMode = setDeliveryMode;
window.updateCartQuantity = updateCartQuantity;
window.removeCartItem = removeCartItem;
window.actualizarCarritoUI = actualizarCarritoUI;
window.obtenerUbicacionGPS = obtenerUbicacionGPS;
window.aplicarCupon = aplicarCupon;
window.quitarDelCarrito = quitarDelCarrito;
window.realizarPedido = realizarPedido;
window.cancelarPedidoCliente = cancelarPedidoCliente;
window._loadPedidosEmpleado = loadPedidosEmpleado;
window.actualizarStockEmpleado = actualizarStockEmpleado;
window._loadMisPedidos = loadMisPedidos;
window.generarReporte = generarReporte;
window.exportarReporte = exportarReporte;
window.loadBackupsTable = loadBackupsTable;
window.crearBackupServer = crearBackupServer;
window.descargarBackupDirecto = descargarBackupDirecto;
window.descargarBackupArchivo = descargarBackupArchivo;
window.restaurarBackupServer = restaurarBackupServer;
window.eliminarBackupServer = eliminarBackupServer;
window.restaurarBackupDesdeArchivo = restaurarBackupDesdeArchivo;

// ══════════════════════════════════════════════
//  SPRINT 5 — HISTORIAL DE COMPRAS (Cliente)
// ══════════════════════════════════════════════

async function loadMisCompras() {
  const container = document.getElementById('misComprasContainer');
  if (!container) return;

  container.innerHTML = `<div class="card" style="margin-bottom:1rem">
    <div class="card-body" style="text-align:center;padding:3rem">
      <i class="fa-solid fa-spinner fa-spin" style="font-size:2rem;color:var(--color-gray-300);margin-bottom:1rem;display:block"></i>
      <p>Cargando historial...</p>
    </div>
  </div>`;

  try {
    const data = await apiGet('/ventas/mis-compras');
    if (!data.success) {
      container.innerHTML = `<div class="card"><div class="card-body" style="text-align:center;padding:3rem">
        <i class="fa-solid fa-triangle-exclamation" style="font-size:2rem;color:var(--color-error);margin-bottom:1rem;display:block"></i>
        <p>No se pudo cargar el historial.</p>
      </div></div>`;
      return;
    }

    if (!data.ventas.length) {
      container.innerHTML = `<div class="card"><div class="card-body" style="text-align:center;padding:3rem">
        <i class="fa-solid fa-file-invoice-dollar" style="font-size:3.5rem;color:var(--color-gray-300);margin-bottom:1rem;display:block"></i>
        <h3 style="font-family:var(--font-heading);font-size:1.5rem;color:var(--color-dark);margin-bottom:0.5rem">Sin compras aún</h3>
        <p style="color:var(--color-gray-500)">Cuando realices tu primer pedido y sea entregado, aparecerá aquí tu factura.</p>
      </div></div>`;
      return;
    }

    const metodoPagoIcon = { 'Efectivo': '💵', 'Código QR': '📱' };

    container.innerHTML = data.ventas.map(v => {
      const detalles = v.pedido?.detalles || [];
      const fecha = new Date(v.fecha).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' });
      const icon = metodoPagoIcon[v.metodo_pago] || '💰';
      return `
      <div class="card" style="margin-bottom:1rem">
        <div class="card-header" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.5rem">
          <div>
            <span style="font-weight:700;color:var(--color-primary)">${v.numero_venta}</span>
            <span style="font-size:0.78rem;color:var(--color-gray-500);margin-left:0.75rem">${fecha}</span>
          </div>
          <div style="display:flex;align-items:center;gap:0.75rem">
            <span style="font-size:0.82rem;background:var(--color-warm-100);color:var(--color-secondary);padding:0.2rem 0.6rem;border-radius:var(--radius-full)">${icon} ${v.metodo_pago}</span>
            <span style="font-weight:800;font-size:1.1rem;color:var(--color-dark)">Bs. ${parseFloat(v.total).toFixed(2)}</span>
            <a href="/api/ventas/${v.id}/factura" target="_blank" class="btn btn-sm" style="background:var(--color-primary);color:white;border:none;padding:0.35rem 0.85rem;border-radius:var(--radius-md);font-size:0.8rem;cursor:pointer;text-decoration:none">
              <i class="fa-solid fa-file-pdf"></i> Descargar PDF
            </a>
          </div>
        </div>
        <div class="card-body" style="padding:1rem 1.25rem">
          <table style="width:100%;border-collapse:collapse;font-size:0.85rem">
            <thead>
              <tr style="border-bottom:1px solid var(--color-gray-200)">
                <th style="text-align:left;padding:0.4rem 0;color:var(--color-gray-500);font-weight:600">Producto</th>
                <th style="text-align:center;padding:0.4rem 0;color:var(--color-gray-500);font-weight:600">Cant.</th>
                <th style="text-align:right;padding:0.4rem 0;color:var(--color-gray-500);font-weight:600">P.U (Bs)</th>
                <th style="text-align:right;padding:0.4rem 0;color:var(--color-gray-500);font-weight:600">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              ${detalles.map(d => `
              <tr style="border-bottom:1px solid var(--color-gray-100)">
                <td style="padding:0.4rem 0">${d.producto?.nombre || '—'}</td>
                <td style="text-align:center;padding:0.4rem 0">${d.cantidad}</td>
                <td style="text-align:right;padding:0.4rem 0">Bs. ${parseFloat(d.precio_unitario).toFixed(2)}</td>
                <td style="text-align:right;padding:0.4rem 0;font-weight:600">Bs. ${parseFloat(d.subtotal).toFixed(2)}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
    }).join('');
  } catch (err) {
    console.error('Error cargando compras:', err);
    container.innerHTML = `<div class="card"><div class="card-body" style="text-align:center;padding:3rem">
      <p style="color:var(--color-error)">Error al cargar el historial de compras.</p>
    </div></div>`;
  }
}

// Enganchar loadMisCompras al navegar a la sección "compras"
document.addEventListener('DOMContentLoaded', () => {
  const linkCompras = document.getElementById('linkCompras');
  if (linkCompras) {
    linkCompras.addEventListener('click', () => loadMisCompras());
  }
});

window.loadMisCompras = loadMisCompras;

// ══════════════════════════════════════════════
//  GESTIÓN DE RESPALDOS (BACKUP & RESTORE)
// ══════════════════════════════════════════════

// ════════════════════════════════════════════════════════════════
//  GESTIÓN DE RESPALDOS (BACKUP & RESTORE CON MODO SEGURO)
// ════════════════════════════════════════════════════════════════

async function loadBackupsTable() {
  const tbody = document.getElementById('backupsTableBody');
  if (!tbody) return;

  tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;padding:2rem;color:var(--color-gray-400)">
    <i class="fa-solid fa-spinner fa-spin" style="font-size:1.5rem;display:block;margin-bottom:0.5rem"></i>Cargando respaldos...
  </td></tr>`;

  try {
    const data = await apiGet('/backup/list');
    if (!data.success) {
      tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;padding:2rem;color:var(--color-error)">Error al cargar la lista de respaldos.</td></tr>`;
      return;
    }

    if (!data.backups || data.backups.length === 0) {
      tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;padding:3rem;color:var(--color-gray-400)">
        <i class="fa-solid fa-folder-open" style="font-size:2.5rem;display:block;margin-bottom:0.5rem"></i>
        No se han encontrado archivos de respaldo guardados.<br>Haz clic en <strong>"Crear Respaldo en Servidor"</strong> para generar el primero.
      </td></tr>`;
      return;
    }

    tbody.innerHTML = data.backups.map(b => {
      const fecha = new Date(b.fecha).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' });
      const isEmergency = b.filename.startsWith('EMERGENCIA_');
      
      const badgeTipo = isEmergency
        ? `<span class="badge" style="background:#FEF3C7;color:#92400E;border:1px solid #FCD34D;font-weight:600;margin-left:0.5rem"><i class="fa-solid fa-shield-halved"></i> Auto-Emergencia</span>`
        : '';

      const iconFile = isEmergency
        ? '<i class="fa-solid fa-shield-cat" style="color:#D97706;margin-right:0.4rem"></i>'
        : '<i class="fa-solid fa-file-code" style="color:var(--color-primary);margin-right:0.4rem"></i>';

      return `<tr>
        <td><strong>${iconFile}${b.filename}</strong>${badgeTipo}</td>
        <td>${fecha}</td>
        <td><span class="badge" style="background:var(--color-gray-100);color:var(--color-dark)">${b.sizeFormatted}</span></td>
        <td style="text-align:right">
          <button class="btn btn-outline btn-sm" onclick="descargarBackupArchivo('${b.filename}')" title="Descargar este archivo"><i class="fa-solid fa-download"></i></button>
          <button class="btn btn-sm" style="background:#D97706;color:#fff;border:none;margin:0 0.2rem" onclick="restaurarBackupServer('${b.filename}')" title="Restaurar este respaldo con Modo Seguro"><i class="fa-solid fa-rotate-left"></i> Restaurar</button>
          <button class="btn btn-danger btn-sm" onclick="eliminarBackupServer('${b.filename}')" title="Eliminar"><i class="fa-solid fa-trash"></i></button>
        </td>
      </tr>`;
    }).join('');
  } catch (err) {
    console.error('Error al cargar respaldos:', err);
  }
}

async function crearBackupServer() {
  showToast('Generando respaldo ultrarrápido...', 'info');
  const data = await apiPost('/backup/create', {});
  if (data.success) {
    swalSuccess('¡Respaldo Creado!', `El archivo ${data.filename} se generó exitosamente.`);
    loadBackupsTable();
  } else {
    swalError('Error', data.message);
  }
}

async function descargarBackupDirecto() {
  showToast('Preparando descarga de respaldo...', 'info');
  const data = await apiPost('/backup/create', {});
  if (data.success && data.data) {
    const jsonStr = JSON.stringify(data.data);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = data.filename || `la_preferida_backup_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Copia de respaldo JSON descargada a tu equipo', 'success');
  } else {
    swalError('Error', 'No se pudo generar la copia de respaldo.');
  }
}

function descargarBackupSQL() {
  const session = getSession();
  showToast('Generando volcado SQL seguro...', 'info');
  fetch(`${API_BASE}/backup/download-sql`, {
    headers: { 'Authorization': `Bearer ${session?.token}` }
  })
    .then(async res => {
      if (!res.ok) throw new Error('Error al generar SQL');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `la_preferida_dump_seguro_${Date.now()}.sql`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Volcado SQL seguro descargado', 'success');
    })
    .catch(err => {
      console.error('Error al descargar SQL:', err);
      swalError('Error', 'No se pudo generar el volcado SQL seguro.');
    });
}

function descargarBackupArchivo(filename) {
  const session = getSession();
  fetch(`${API_BASE}/backup/download/${filename}`, {
    headers: { 'Authorization': `Bearer ${session?.token}` }
  })
    .then(res => res.blob())
    .then(blob => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    })
    .catch(() => showToast('Error al descargar archivo', 'error'));
}

async function restaurarBackupServer(filename) {
  if (window.Swal) {
    const result = await Swal.fire({
      icon: 'warning',
      title: '¿Restaurar Base de Datos?',
      html: `
        <div style="text-align:left;font-size:0.88rem;color:#374151;line-height:1.5">
          <p style="margin-bottom:0.75rem">Se aplicará la copia: <strong>${filename}</strong></p>
          
          <div style="background:#EFF6FF;border:1px solid #BFDBFE;padding:0.75rem 1rem;border-radius:8px;margin-bottom:0.85rem">
            <label style="display:flex;align-items:flex-start;gap:0.6rem;cursor:pointer;font-weight:600;color:#1E40AF">
              <input type="checkbox" id="chkPreservarCompras" checked style="margin-top:0.2rem;transform:scale(1.25);accent-color:#2563EB">
              <span>🛡️ Modo Seguro: Conservar compras y pedidos de clientes (Recomendado)</span>
            </label>
            <p style="margin:0.35rem 0 0 1.7rem;font-size:0.8rem;color:#3B82F6">
              Mantiene intacto todo el historial de ventas, pedidos y detalles actuales. Solo actualiza productos, usuarios, roles y descuentos.
            </p>
          </div>

          <div style="background:#ECFDF5;border:1px solid #A7F3D0;padding:0.6rem 0.85rem;border-radius:6px;font-size:0.8rem;color:#065F46">
            <i class="fa-solid fa-shield-halved" style="margin-right:0.3rem"></i>
            Se creará automáticamente un respaldo de emergencia de tus datos actuales antes de restaurar.
          </div>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: '<i class="fa-solid fa-rotate-left"></i> Sí, Restaurar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#D97706',
      cancelButtonColor: '#6B7280',
      preConfirm: () => {
        const chk = document.getElementById('chkPreservarCompras');
        return {
          preservarCompras: chk ? chk.checked : true
        };
      }
    });

    if (!result.isConfirmed) return;

    const preservarCompras = result.value.preservarCompras;
    showToast('Restaurando datos...', 'info');
    const data = await apiPost(`/backup/restore/${filename}`, { preservarCompras });
    if (data.success) {
      swalSuccess('¡Restauración Exitosa!', data.message);
      loadBackupsTable();
    } else {
      swalError('Error al Restaurar', data.message);
    }
  } else {
    const ok = confirm(`¿Deseas restaurar ${filename}?`);
    if (!ok) return;
    const data = await apiPost(`/backup/restore/${filename}`, { preservarCompras: true });
    if (data.success) {
      alert(data.message);
      loadBackupsTable();
    } else {
      alert(data.message);
    }
  }
}

async function eliminarBackupServer(filename) {
  const ok = await swalConfirm('¿Eliminar Respaldo?', `¿Deseas eliminar permanentemente ${filename}?`, 'Sí, eliminar');
  if (!ok) return;

  const data = await apiDelete(`/backup/${filename}`);
  if (data.success) {
    showToast('Respaldo eliminado', 'warning');
    loadBackupsTable();
  } else {
    swalError('Error', data.message);
  }
}

async function restaurarBackupDesdeArchivo(event) {
  const file = event.target.files[0];
  if (!file) return;

  if (window.Swal) {
    const result = await Swal.fire({
      icon: 'warning',
      title: '¿Restaurar desde Archivo?',
      html: `
        <div style="text-align:left;font-size:0.88rem;color:#374151;line-height:1.5">
          <p style="margin-bottom:0.75rem">Archivo seleccionado: <strong>${file.name}</strong></p>
          
          <div style="background:#EFF6FF;border:1px solid #BFDBFE;padding:0.75rem 1rem;border-radius:8px;margin-bottom:0.85rem">
            <label style="display:flex;align-items:flex-start;gap:0.6rem;cursor:pointer;font-weight:600;color:#1E40AF">
              <input type="checkbox" id="chkPreservarComprasUpload" checked style="margin-top:0.2rem;transform:scale(1.25);accent-color:#2563EB">
              <span>🛡️ Modo Seguro: Conservar compras y pedidos de clientes (Recomendado)</span>
            </label>
            <p style="margin:0.35rem 0 0 1.7rem;font-size:0.8rem;color:#3B82F6">
              Mantiene intacto todo el historial de ventas, pedidos y detalles actuales. Solo actualiza productos, usuarios, roles y descuentos.
            </p>
          </div>

          <div style="background:#ECFDF5;border:1px solid #A7F3D0;padding:0.6rem 0.85rem;border-radius:6px;font-size:0.8rem;color:#065F46">
            <i class="fa-solid fa-shield-halved" style="margin-right:0.3rem"></i>
            Se creará automáticamente un respaldo de emergencia de tus datos actuales antes de restaurar.
          </div>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: '<i class="fa-solid fa-rotate-left"></i> Sí, Restaurar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#D97706',
      cancelButtonColor: '#6B7280',
      preConfirm: () => {
        const chk = document.getElementById('chkPreservarComprasUpload');
        return {
          preservarCompras: chk ? chk.checked : true
        };
      }
    });

    if (!result.isConfirmed) {
      event.target.value = '';
      return;
    }

    const preservarCompras = result.value.preservarCompras;
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const backupData = JSON.parse(e.target.result);
        showToast('Restaurando datos desde archivo subido...', 'info');
        const data = await apiPost('/backup/restore-upload', { backupData, preservarCompras });
        if (data.success) {
          swalSuccess('¡Restauración Exitosa!', data.message);
          loadBackupsTable();
        } else {
          swalError('Error al restaurar', data.message);
        }
      } catch (err) {
        swalError('Archivo Inválido', 'El archivo seleccionado no tiene un formato JSON válido.');
      }
      event.target.value = '';
    };
    reader.readAsText(file);
  } else {
    const ok = confirm(`¿Deseas restaurar desde ${file.name}?`);
    if (!ok) { event.target.value = ''; return; }
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const backupData = JSON.parse(e.target.result);
        const data = await apiPost('/backup/restore-upload', { backupData, preservarCompras: true });
        if (data.success) {
          alert(data.message);
          loadBackupsTable();
        } else {
          alert(data.message);
        }
      } catch (err) {
        alert('Archivo inválido');
      }
      event.target.value = '';
    };
    reader.readAsText(file);
  }
}

window.loadBackupsTable = loadBackupsTable;
window.crearBackupServer = crearBackupServer;
window.descargarBackupDirecto = descargarBackupDirecto;
window.descargarBackupSQL = descargarBackupSQL;
window.descargarBackupArchivo = descargarBackupArchivo;
window.restaurarBackupServer = restaurarBackupServer;
window.eliminarBackupServer = eliminarBackupServer;
window.restaurarBackupDesdeArchivo = restaurarBackupDesdeArchivo;


// Enganchar cargar respaldos al hacer clic en el linkBackups
document.addEventListener('DOMContentLoaded', () => {
  const linkBackups = document.getElementById('linkBackups');
  if (linkBackups) {
    linkBackups.addEventListener('click', () => loadBackupsTable());
  }
});
