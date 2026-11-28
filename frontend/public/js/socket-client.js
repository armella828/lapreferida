/* =============================================
   La Preferida — Socket.IO Client (Sprint 4)
   Gestiona notificaciones en tiempo real
   ============================================= */

(function () {
  'use strict';

  // URL del servidor Socket.IO.
  // En producción (Render mismo origen): usa window.location.origin
  const isLocal = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
  let socketBase = (window.__API_URL__ && window.__API_URL__ !== '' && !window.__API_URL__.includes('%'))
    ? window.__API_URL__
    : (typeof window !== 'undefined' ? window.location.origin : '');
  if (!isLocal && socketBase.includes('localhost')) {
    socketBase = (typeof window !== 'undefined' ? window.location.origin : '');
  }
  const SOCKET_URL = socketBase;
  let socket = null;

  // ── Inicializar Socket.IO ────────────────────────────────────
  function initSocket(user) {
    if (!window.io) {
      console.warn('Socket.IO no cargado — notificaciones desactivadas.');
      return;
    }

    socket = window.io(SOCKET_URL, { transports: ['websocket', 'polling'] });

    socket.on('connect', () => {
      console.log('🔌 Conectado a Socket.IO:', socket.id);
      socket.emit('join', { rol_id: user.rol_id, user_id: user.id });
    });

    socket.on('disconnect', () => {
      console.log('🔌 Desconectado de Socket.IO');
    });

    // ── Eventos según rol ──
    if (user.rol_id === 1) setupAdminEvents();
    if (user.rol_id === 2) setupEmpleadoEvents();
    if (user.rol_id === 3) setupClienteEvents(user.id);
  }

  // ── Eventos para el Administrador ───────────────────────────
  function setupAdminEvents() {
    socket.on('nuevo-pedido', ({ pedido }) => {
      showNotificationBadge();
      addNotification({
        tipo: 'pedido',
        icon: 'fa-box',
        color: '#7B4F2E',
        titulo: '¡Nuevo Pedido!',
        msg: `Pedido #${pedido.id} de ${pedido.cliente?.nombre} — Bs. ${parseFloat(pedido.total).toFixed(2)}`,
        time: new Date()
      });
      showToastNotif(`🛒 Nuevo pedido #${pedido.id} recibido`, 'info');
      // Actualizar dashboard si está visible
      if (window._loadDashboardStats) window._loadDashboardStats();
      if (window._loadPedidosTable) window._loadPedidosTable();
    });

    socket.on('pedido-actualizado', ({ pedido_id, estado }) => {
      addNotification({ tipo: 'estado', icon: 'fa-rotate', color: '#C49A4A', titulo: 'Pedido actualizado', msg: `Pedido #${pedido_id} → ${formatEstado(estado)}`, time: new Date() });
      if (window._loadPedidosTable) window._loadPedidosTable();
      if (estado === 'entregado') {
        if (window._loadDashboardStats) window._loadDashboardStats();
        if (window._loadDashboardCharts) window._loadDashboardCharts();
      }
    });

    socket.on('pedido-cancelado', ({ pedido_id }) => {
      showNotificationBadge();
      addNotification({ tipo: 'cancelado', icon: 'fa-circle-xmark', color: '#E74C3C', titulo: 'Pedido cancelado', msg: `Pedido #${pedido_id} fue cancelado`, time: new Date() });
      showToastNotif(`❌ Pedido #${pedido_id} cancelado`, 'warning');
      if (window._loadPedidosTable) window._loadPedidosTable();
      if (window._loadDashboardStats) window._loadDashboardStats();
      if (window._loadDashboardCharts) window._loadDashboardCharts();
    });

    socket.on('productos-cambiados', () => {
      if (window._loadProductosAdmin) window._loadProductosAdmin();
      if (window._loadDashboardStats) window._loadDashboardStats();
    });

    socket.on('stock-bajo', ({ producto }) => {
      showNotificationBadge();
      addNotification({ tipo: 'stock', icon: 'fa-triangle-exclamation', color: '#E67E22', titulo: '⚠️ Stock bajo', msg: `${producto.nombre} — ${producto.stock} unidades restantes`, time: new Date() });
      showToastNotif(`⚠️ Stock bajo: ${producto.nombre} (${producto.stock} ud.)`, 'warning');
    });

    socket.on('sin-stock', ({ producto }) => {
      showNotificationBadge();
      addNotification({ tipo: 'stock', icon: 'fa-ban', color: '#E74C3C', titulo: '🚨 Sin stock', msg: `${producto.nombre} se agotó`, time: new Date() });
      showToastNotif(`🚨 ¡${producto.nombre} sin stock!`, 'error');
    });
  }

  // ── Eventos para el Empleado ─────────────────────────────────
  function setupEmpleadoEvents() {
    socket.on('nuevo-pedido', ({ pedido }) => {
      showNotificationBadge();
      addNotification({ tipo: 'pedido', icon: 'fa-box', color: '#7B4F2E', titulo: '¡Nuevo Pedido!', msg: `Pedido #${pedido.id} de ${pedido.cliente?.nombre} — Bs. ${parseFloat(pedido.total).toFixed(2)}`, time: new Date() });
      showToastNotif(`🛒 Nuevo pedido #${pedido.id}`, 'info');
      if (window._loadPedidosEmpleado) window._loadPedidosEmpleado();
    });

    socket.on('pedido-cancelado', ({ pedido_id }) => {
      showNotificationBadge();
      addNotification({ tipo: 'cancelado', icon: 'fa-circle-xmark', color: '#E74C3C', titulo: 'Pedido cancelado', msg: `Pedido #${pedido_id} fue cancelado`, time: new Date() });
      showToastNotif(`❌ Pedido #${pedido_id} cancelado`, 'warning');
      if (window._loadPedidosEmpleado) window._loadPedidosEmpleado();
    });

    socket.on('pedido-actualizado', ({ pedido_id, estado }) => {
      addNotification({ tipo: 'estado', icon: 'fa-rotate', color: '#C49A4A', titulo: 'Pedido actualizado', msg: `Pedido #${pedido_id} → ${formatEstado(estado)}`, time: new Date() });
      if (window._loadPedidosEmpleado) window._loadPedidosEmpleado();
    });

    socket.on('productos-cambiados', () => {
      if (window.loadProductosEmpleado) window.loadProductosEmpleado();
    });

    socket.on('stock-bajo', ({ producto }) => {
      showNotificationBadge();
      addNotification({ tipo: 'stock', icon: 'fa-triangle-exclamation', color: '#E67E22', titulo: '⚠️ Stock bajo', msg: `${producto.nombre} — ${producto.stock} unidades`, time: new Date() });
      showToastNotif(`⚠️ Stock bajo: ${producto.nombre}`, 'warning');
    });

    socket.on('sin-stock', ({ producto }) => {
      showNotificationBadge();
      addNotification({ tipo: 'stock', icon: 'fa-ban', color: '#E74C3C', titulo: 'Sin stock', msg: `${producto.nombre} se agotó`, time: new Date() });
      showToastNotif(`🚨 ¡${producto.nombre} sin stock!`, 'error');
    });
  }

  // ── Eventos para el Cliente ──────────────────────────────────
  function setupClienteEvents() {
    socket.on('estado-pedido', ({ pedido_id, estado, mensaje }) => {
      showToastNotif(`📦 Pedido #${pedido_id}: ${mensaje}`, getToastType(estado));
      // Actualizar badge de estado en la UI del cliente
      const badge = document.querySelector(`[data-pedido-id="${pedido_id}"] .pedido-estado-badge`);
      if (badge) {
        badge.innerHTML = getEstadoBadge(estado);
        badge.parentElement.style.animation = 'pulse 0.5s ease';
      }
      // Recargar mis pedidos si la sección está visible
      if (window._loadMisPedidos) window._loadMisPedidos();
      // Si la pantalla de detalle de pedido está abierta, refrescarla en vivo
      const detailSec = document.getElementById('section-pedido-detalle');
      if (detailSec && detailSec.style.display !== 'none' && window.verDetallePedido) {
        if (!window._currentViewingPedidoId || window._currentViewingPedidoId == pedido_id) {
          window.verDetallePedido(pedido_id);
        }
      }
      // Si ya fue entregado, refrescar "Mis compras"
      if (estado === 'entregado' && window.loadMisCompras) window.loadMisCompras();
    });

    socket.on('productos-cambiados', () => {
      if (window._loadCatalogoCliente) window._loadCatalogoCliente();
    });
  }

  // ── Notificaciones UI ────────────────────────────────────────
  const notificaciones = [];

  function showNotificationBadge() {
    const badge = document.getElementById('notifBadge');
    if (badge) {
      const count = parseInt(badge.textContent || '0') + 1;
      badge.textContent = count;
      badge.style.display = 'flex';
    }
  }

  function addNotification({ tipo, icon, color, titulo, msg, time }) {
    notificaciones.unshift({ tipo, icon, color, titulo, msg, time });
    if (notificaciones.length > 20) notificaciones.pop();
    renderNotifications();
  }

  function renderNotifications() {
    const list = document.getElementById('notifList');
    if (!list) return;
    if (!notificaciones.length) {
      list.innerHTML = '<div style="text-align:center;padding:2rem;color:var(--color-gray-400)"><i class="fa-solid fa-bell-slash" style="font-size:2rem;display:block;margin-bottom:0.5rem"></i>Sin notificaciones</div>';
      return;
    }
    list.innerHTML = notificaciones.map(n => `
      <div class="notif-item" style="display:flex;gap:0.75rem;padding:0.875rem 1rem;border-bottom:1px solid var(--color-gray-100);align-items:flex-start;cursor:default">
        <div style="width:36px;height:36px;border-radius:50%;background:${n.color}20;display:flex;align-items:center;justify-content:center;flex-shrink:0;color:${n.color}">
          <i class="fa-solid ${n.icon}" style="font-size:0.9rem"></i>
        </div>
        <div style="flex:1;min-width:0">
          <p style="font-weight:600;font-size:0.82rem;color:var(--color-dark);margin:0 0 0.2rem">${n.titulo}</p>
          <p style="font-size:0.78rem;color:var(--color-gray-500);margin:0;white-space:normal">${n.msg}</p>
          <p style="font-size:0.7rem;color:var(--color-gray-400);margin:0.2rem 0 0">${n.time.toLocaleTimeString('es-ES', {hour:'2-digit',minute:'2-digit'})}</p>
        </div>
      </div>
    `).join('');
  }

  function showToastNotif(message, type) {
    // Usar la función global de toast si existe
    if (window.showToast) window.showToast(message, type);
  }

  // ── Helpers ───────────────────────────────────────────────────
  function formatEstado(estado) {
    const labels = { pendiente: 'Pendiente', aceptado: 'Aceptado', en_preparacion: 'En preparación', listo: 'Listo', entregado: 'Entregado', cancelado: 'Cancelado' };
    return labels[estado] || estado;
  }

  function getToastType(estado) {
    const types = { pendiente: 'info', aceptado: 'success', en_preparacion: 'info', listo: 'success', entregado: 'success', cancelado: 'error' };
    return types[estado] || 'info';
  }

  function getEstadoBadge(estado) {
    const badges = {
      pendiente: '<span class="badge" style="background:var(--color-info-light,#EBF5FB);color:#1a6fa8"><i class="fa-solid fa-clock"></i> Pendiente</span>',
      aceptado: '<span class="badge" style="background:rgba(196,154,74,0.15);color:#b7770d"><i class="fa-solid fa-check"></i> Aceptado</span>',
      en_preparacion: '<span class="badge" style="background:rgba(123,79,46,0.1);color:var(--color-primary)"><i class="fa-solid fa-fire"></i> En preparación</span>',
      listo: '<span class="badge" style="background:var(--color-success-light,#EAFAF1);color:#1e8449"><i class="fa-solid fa-check-double"></i> Listo</span>',
      entregado: '<span class="badge" style="background:var(--color-success-light,#EAFAF1);color:#1e8449"><i class="fa-solid fa-circle-check"></i> Entregado</span>',
      cancelado: '<span class="badge" style="background:rgba(231,76,60,0.1);color:#E74C3C"><i class="fa-solid fa-circle-xmark"></i> Cancelado</span>',
    };
    return badges[estado] || estado;
  }

  // Inicializar panel de notificaciones (toggle)
  function initNotifPanel() {
    const btn = document.getElementById('notifBtn');
    const panel = document.getElementById('notifPanel');
    const closeBtn = document.getElementById('notifClose');
    const clearBtn = document.getElementById('notifClear');

    if (btn && panel) {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        panel.classList.toggle('open');
        // Limpiar badge al abrir
        const badge = document.getElementById('notifBadge');
        if (badge) badge.style.display = 'none';
        renderNotifications();
      });
      document.addEventListener('click', (e) => {
        if (!panel.contains(e.target) && e.target !== btn) panel.classList.remove('open');
      });
    }
    if (closeBtn) closeBtn.addEventListener('click', () => panel?.classList.remove('open'));
    if (clearBtn) clearBtn.addEventListener('click', () => {
      notificaciones.length = 0;
      renderNotifications();
    });
  }

  // ── Exportar ─────────────────────────────────────────────────
  window.lpSocket = { initSocket, initNotifPanel, addNotification, getEstadoBadge, formatEstado };
})();
