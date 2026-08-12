/* =============================================
   La Preferida — Auth JS
   Login + Register lógica del cliente
   ============================================= */

// URL base del backend — inyectada desde window.__API_URL__ (definida en cada HTML
// mediante %VITE_API_URL% que Vite reemplaza en build y en el servidor de desarrollo).
// Si no está definida, usa ruta relativa para compatibilidad local.
const API_BASE = (typeof window !== 'undefined' && window.__API_URL__ ? window.__API_URL__ : '') + '/api';

// ── Utilidades ──────────────────────────────────
function showAlert(container, message, type = 'error') {
  const icons = { error: '⚠️', success: '✅', warning: '⚡', info: 'ℹ️' };
  container.innerHTML = `
    <div class="alert alert-${type}" role="alert">
      <span>${icons[type] || '⚠️'}</span>
      <span>${message}</span>
    </div>`;
  container.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function clearAlert(container) {
  container.innerHTML = '';
}

function setButtonLoading(btn, loading, originalText) {
  if (loading) {
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner"></span> Procesando...`;
  } else {
    btn.disabled = false;
    btn.innerHTML = originalText;
  }
}

function saveSession(token, user) {
  localStorage.setItem('lp_token', token);
  localStorage.setItem('lp_user', JSON.stringify(user));
}

function getSession() {
  const token = localStorage.getItem('lp_token');
  const user = localStorage.getItem('lp_user');
  if (token && user) {
    return { token, user: JSON.parse(user) };
  }
  return null;
}

function getRoleRoute(rol_id) {
  const routes = {
    1: '/dashboard-admin.html',
    2: '/dashboard-empleado.html',
    3: '/dashboard-cliente.html'
  };
  return routes[rol_id] || '/dashboard-cliente.html';
}

// ── Password Strength ──────────────────────────
function checkPasswordStrength(password) {
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (score <= 1) return { level: 'weak',   label: 'Débil',   color: '#C0392B' };
  if (score <= 2) return { level: 'medium', label: 'Media',   color: '#E67E22' };
  return              { level: 'strong', label: 'Fuerte',  color: '#27AE60' };
}

// ── Toggle password visibility ─────────────────
function initPasswordToggles() {
  document.querySelectorAll('.toggle-password').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.target;
      const input = document.getElementById(targetId);
      if (!input) return;

      if (input.type === 'password') {
        input.type = 'text';
        btn.innerHTML = '🙈';
      } else {
        input.type = 'password';
        btn.innerHTML = '👁️';
      }
    });
  });
}

// ══════════════════════════════════════════════
//  LOGIN
// ══════════════════════════════════════════════
function initLogin() {
  const form = document.getElementById('loginForm');
  if (!form) return;

  // Si ya está autenticado, redirigir
  const session = getSession();
  if (session) {
    window.location.href = getRoleRoute(session.user.rol_id);
    return;
  }

  initPasswordToggles();

  const alertBox = document.getElementById('loginAlert');
  const submitBtn = document.getElementById('loginBtn');
  const submitBtnText = submitBtn.innerHTML;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAlert(alertBox);

    const email = document.getElementById('email').value.trim();
    const contrasena = document.getElementById('contrasena').value;

    if (!email || !contrasena) {
      showAlert(alertBox, 'Por favor completa todos los campos.', 'error');
      return;
    }

    setButtonLoading(submitBtn, true, submitBtnText);

    try {
      const response = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, contrasena })
      });

      const data = await response.json();

      if (data.success) {
        saveSession(data.token, data.user);
        showAlert(alertBox, data.message, 'success');

        setTimeout(() => {
          window.location.href = getRoleRoute(data.user.rol_id);
        }, 800);
      } else {
        showAlert(alertBox, data.message, 'error');
        setButtonLoading(submitBtn, false, submitBtnText);
      }
    } catch (error) {
      console.error('Error en login:', error);
      showAlert(alertBox, 'Error de conexión. Por favor intenta nuevamente.', 'error');
      setButtonLoading(submitBtn, false, submitBtnText);
    }
  });
}

// ══════════════════════════════════════════════
//  REGISTER
// ══════════════════════════════════════════════
function initRegister() {
  const form = document.getElementById('registerForm');
  if (!form) return;

  // Si ya está autenticado, redirigir
  const session = getSession();
  if (session) {
    window.location.href = getRoleRoute(session.user.rol_id);
    return;
  }

  initPasswordToggles();

  const alertBox = document.getElementById('registerAlert');
  const submitBtn = document.getElementById('registerBtn');
  const submitBtnText = submitBtn.innerHTML;
  const passwordInput = document.getElementById('contrasena');
  const confirmInput = document.getElementById('confirmar_contrasena');

  // Indicador de fortaleza de contraseña
  if (passwordInput) {
    const strengthFill = document.getElementById('strengthFill');
    const strengthLabel = document.getElementById('strengthLabel');

    passwordInput.addEventListener('input', () => {
      const val = passwordInput.value;
      if (!val) {
        strengthFill.style.width = '0';
        strengthLabel.textContent = '';
        return;
      }
      const { level, label, color } = checkPasswordStrength(val);
      strengthFill.className = `strength-fill ${level}`;
      strengthFill.style.background = color;
      strengthLabel.textContent = `Fortaleza: ${label}`;
      strengthLabel.style.color = color;
    });
  }

  // Validación de confirmación de contraseña en tiempo real
  if (confirmInput) {
    confirmInput.addEventListener('input', () => {
      const pass = passwordInput.value;
      const confirm = confirmInput.value;
      if (confirm && pass !== confirm) {
        confirmInput.classList.add('error');
        confirmInput.classList.remove('success');
      } else if (confirm) {
        confirmInput.classList.remove('error');
        confirmInput.classList.add('success');
      }
    });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAlert(alertBox);

    const nombre = document.getElementById('nombre').value.trim();
    const apellido = document.getElementById('apellido').value.trim();
    const email = document.getElementById('email').value.trim();
    const contrasena = document.getElementById('contrasena').value;
    const confirmar = document.getElementById('confirmar_contrasena').value;
    const telefono = document.getElementById('telefono').value.trim();
    const rol_id = document.getElementById('rol_id').value;

    // Validaciones
    if (!nombre || !apellido || !email || !contrasena) {
      showAlert(alertBox, 'Por favor completa todos los campos obligatorios.', 'error');
      return;
    }

    if (contrasena.length < 6) {
      showAlert(alertBox, 'La contraseña debe tener al menos 6 caracteres.', 'error');
      return;
    }

    if (contrasena !== confirmar) {
      showAlert(alertBox, 'Las contraseñas no coinciden.', 'error');
      return;
    }

    setButtonLoading(submitBtn, true, submitBtnText);

    try {
      const response = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre, apellido, email, contrasena, telefono, rol_id })
      });

      const data = await response.json();

      if (data.success) {
        saveSession(data.token, data.user);
        showAlert(alertBox, data.message, 'success');

        setTimeout(() => {
          window.location.href = getRoleRoute(data.user.rol_id);
        }, 1000);
      } else {
        showAlert(alertBox, data.message, 'error');
        setButtonLoading(submitBtn, false, submitBtnText);
      }
    } catch (error) {
      console.error('Error en registro:', error);
      showAlert(alertBox, 'Error de conexión. Por favor intenta nuevamente.', 'error');
      setButtonLoading(submitBtn, false, submitBtnText);
    }
  });
}

// ── Init ─────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initLogin();
  initRegister();
});
