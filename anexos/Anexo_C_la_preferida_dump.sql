-- =========================================================
-- BASE DE DATOS: la_preferida
-- SISTEMA: Panadería & Repostería "La Preferida"
-- MATERIA: Taller II - UAJMS
-- ESTUDIANTE: Isaias Edmundo Armella
-- DOCENTE: Ing. José Renzo Espinoza
-- FECHA DE EXPORTACIÓN: 2026-08-24T16:00:52.198Z
-- =========================================================

-- 1. TABLA: roles
DROP TABLE IF EXISTS detalle_pedidos CASCADE;
DROP TABLE IF EXISTS ventas CASCADE;
DROP TABLE IF EXISTS pedidos CASCADE;
DROP TABLE IF EXISTS productos CASCADE;
DROP TABLE IF EXISTS usuarios CASCADE;
DROP TABLE IF EXISTS roles CASCADE;

CREATE TABLE roles (
  id SERIAL PRIMARY KEY,
  nombre_rol VARCHAR(50) UNIQUE NOT NULL
);

CREATE TABLE usuarios (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  apellido VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  contrasena VARCHAR(255) DEFAULT '$2a$10$e8gVwR2rWq6Z6s.qM.WbxejU8P4lQ8FqG1V0xQh/PzqG8P4lQ8FqG',
  telefono VARCHAR(30),
  rol_id INTEGER REFERENCES roles(id) ON DELETE SET NULL,
  fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE productos (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(150) NOT NULL,
  descripcion TEXT,
  precio NUMERIC(10,2) NOT NULL,
  stock INTEGER NOT NULL DEFAULT 0,
  categoria VARCHAR(50) NOT NULL,
  imagen VARCHAR(255),
  activo BOOLEAN DEFAULT TRUE,
  fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE pedidos (
  id SERIAL PRIMARY KEY,
  usuario_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
  estado VARCHAR(50) DEFAULT 'pendiente',
  total NUMERIC(10,2) NOT NULL,
  metodo_pago VARCHAR(50),
  tipo_entrega VARCHAR(50),
  fecha_entrega DATE,
  hora_entrega VARCHAR(30),
  direccion TEXT,
  notas TEXT,
  fecha_pedido TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE detalle_pedidos (
  id SERIAL PRIMARY KEY,
  pedido_id INTEGER REFERENCES pedidos(id) ON DELETE CASCADE,
  producto_id INTEGER REFERENCES productos(id) ON DELETE SET NULL,
  cantidad INTEGER NOT NULL,
  precio_unitario NUMERIC(10,2) NOT NULL,
  subtotal NUMERIC(10,2) NOT NULL
);

CREATE TABLE ventas (
  id SERIAL PRIMARY KEY,
  numero_venta VARCHAR(50) UNIQUE NOT NULL,
  cliente_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
  pedido_id INTEGER REFERENCES pedidos(id) ON DELETE SET NULL,
  fecha TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  total NUMERIC(10,2) NOT NULL,
  metodo_pago VARCHAR(50),
  estado_pago VARCHAR(50) DEFAULT 'Completado'
);

-- INSERTS: roles (3 registros)
INSERT INTO roles (id, nombre_rol) VALUES (1, 'Administrador') ON CONFLICT (id) DO NOTHING;
INSERT INTO roles (id, nombre_rol) VALUES (2, 'Empleado') ON CONFLICT (id) DO NOTHING;
INSERT INTO roles (id, nombre_rol) VALUES (3, 'Cliente') ON CONFLICT (id) DO NOTHING;
SELECT setval('roles_id_seq', (SELECT MAX(id) FROM roles));

-- INSERTS: usuarios (7 registros)
INSERT INTO usuarios (id, nombre, apellido, email, telefono, rol_id, fecha_creacion) VALUES (1, 'Admin', 'La Preferida', 'admin@lapreferida.com', '0000-0000', 1, 'Tue Jun 16 2026 20:54:22 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO usuarios (id, nombre, apellido, email, telefono, rol_id, fecha_creacion) VALUES (11, 'TestUIDel', 'Prueba', 'uidelete_1785886819209@example.com', NULL, 3, 'Tue Aug 04 2026 19:40:19 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO usuarios (id, nombre, apellido, email, telefono, rol_id, fecha_creacion) VALUES (15, 'isaias', 'armella', 'isaias@cliente.com', '76037322', 3, 'Tue Aug 04 2026 20:03:52 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO usuarios (id, nombre, apellido, email, telefono, rol_id, fecha_creacion) VALUES (16, 'JUAN', 'MOSCOSO', 'juan@empleado.com', '71693009', 2, 'Tue Aug 04 2026 20:05:06 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO usuarios (id, nombre, apellido, email, telefono, rol_id, fecha_creacion) VALUES (17, 'Carlos', 'Panadero', 'empleado@lapreferida.com', '9999-1234', 2, 'Tue Aug 04 2026 20:22:23 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO usuarios (id, nombre, apellido, email, telefono, rol_id, fecha_creacion) VALUES (18, 'CancelTest', 'Prueba', 'canceltest_1785889481417@example.com', NULL, 3, 'Tue Aug 04 2026 20:24:41 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO usuarios (id, nombre, apellido, email, telefono, rol_id, fecha_creacion) VALUES (24, 'Público', 'General', 'mostrador@lapreferida.com', '0000-0000', 3, 'Sat Aug 08 2026 23:24:25 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
SELECT setval('usuarios_id_seq', (SELECT MAX(id) FROM usuarios));

-- INSERTS: productos (19 registros)
INSERT INTO productos (id, nombre, descripcion, precio, stock, categoria, imagen, activo, fecha_creacion) VALUES (1, 'Pan Dulce', 'Suaves y esponjosos, horneados cada mañana. Textura tierna y sabor dulce irresistible.', 1.50, 39, 'pan-dulce', '/img/pan_dulce.png', TRUE, 'Fri Jul 17 2026 21:06:36 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO productos (id, nombre, descripcion, precio, stock, categoria, imagen, activo, fecha_creacion) VALUES (2, 'Pan Panchito', 'Pan alargado con corteza dorada y miga suave. Perfecto para acompañar cualquier comida.', 1.00, 36, 'pan-salado', '/img/pan_panchito.jpg', TRUE, 'Fri Jul 17 2026 21:06:36 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO productos (id, nombre, descripcion, precio, stock, categoria, imagen, activo, fecha_creacion) VALUES (3, 'Sobadito', 'Pan rústico sobado a mano, con corteza crujiente y miga esponjosa de sabor inigualable.', 1.25, 47, 'artesanal', '/img/sobadito.jpg', TRUE, 'Fri Jul 17 2026 21:06:36 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO productos (id, nombre, descripcion, precio, stock, categoria, imagen, activo, fecha_creacion) VALUES (4, 'Espiral de Canela', 'Rollo de pan dulce en espiral con relleno de canela y azúcar. Crujiente por fuera, suave por dentro.', 2.00, 18, 'reposteria', '/img/espiral.jpg', TRUE, 'Fri Jul 17 2026 21:06:36 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO productos (id, nombre, descripcion, precio, stock, categoria, imagen, activo, fecha_creacion) VALUES (5, 'Pan de Leche', 'Redondo, brillante y con corteza suave. Nuestro pan de leche cl�sico que nunca falla.', 1.00, 58, 'pan-salado', '/img/pan_sobadito.png', TRUE, 'Fri Jul 17 2026 21:06:36 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO productos (id, nombre, descripcion, precio, stock, categoria, imagen, activo, fecha_creacion) VALUES (6, 'Torta de Chocolate', 'Húmeda torta de chocolate con cobertura cremosa. Perfecta para celebraciones especiales.', 250.00, 9, 'reposteria', '/img/torta_chocolate.png', TRUE, 'Fri Jul 17 2026 21:06:36 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO productos (id, nombre, descripcion, precio, stock, categoria, imagen, activo, fecha_creacion) VALUES (7, 'Croissant', 'Hojaldrado y mantequilloso, de la tradición francesa. Crujiente por fuera y suave por dentro.', 2.50, 6, 'artesanal', '/img/croissant.png', TRUE, 'Fri Jul 17 2026 21:06:36 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO productos (id, nombre, descripcion, precio, stock, categoria, imagen, activo, fecha_creacion) VALUES (8, 'Cheesecake', 'Cremoso pastel de queso con base de galleta y coulis de fresa. Una delicia irresistible.', 4.00, 3, 'reposteria', '/img/cheesecake.png', TRUE, 'Fri Jul 17 2026 21:06:36 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO productos (id, nombre, descripcion, precio, stock, categoria, imagen, activo, fecha_creacion) VALUES (9, 'Pan Miga', 'Pan de miga suave, ideal para desayunos.', 1.00, 46, 'pan-salado', '/img/pan_miga.png', TRUE, 'Wed Aug 05 2026 00:33:48 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO productos (id, nombre, descripcion, precio, stock, categoria, imagen, activo, fecha_creacion) VALUES (10, 'Pan Especial', 'Pan especial de la casa, horneado al dia.', 1.00, 4, 'pan-salado', '/img/pan_especial.png', TRUE, 'Wed Aug 05 2026 00:33:48 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO productos (id, nombre, descripcion, precio, stock, categoria, imagen, activo, fecha_creacion) VALUES (11, 'Cuerno Negro', 'Cuerno de pan con terminacion tostada oscura.', 1.00, 66, 'general', '/img/cuerno_negro.png', TRUE, 'Wed Aug 05 2026 00:33:48 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO productos (id, nombre, descripcion, precio, stock, categoria, imagen, activo, fecha_creacion) VALUES (12, 'Cuerno Harina', 'Cuerno espolvoreado con harina, esponjoso.', 1.00, 63, 'general', '/img/cuerno_harina.png', TRUE, 'Wed Aug 05 2026 00:33:48 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO productos (id, nombre, descripcion, precio, stock, categoria, imagen, activo, fecha_creacion) VALUES (13, 'Cupcakes', 'Deliciosos panquecitos decorados con crema batida y chispas de colores.', 3.00, 24, 'reposteria', '/img/cupcakes.png', TRUE, 'Wed Aug 05 2026 01:27:16 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO productos (id, nombre, descripcion, precio, stock, categoria, imagen, activo, fecha_creacion) VALUES (14, 'Donas Glaseadas', 'Donas suaves e esponjosas cubiertas con variedad de glaseados y coberturas.', 2.50, 22, 'reposteria', '/img/donuts.png', TRUE, 'Wed Aug 05 2026 01:27:16 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO productos (id, nombre, descripcion, precio, stock, categoria, imagen, activo, fecha_creacion) VALUES (15, 'Pan Artesanal', 'Pan rustico horneado en piso de piedra con masa madre y larga fermentacion.', 3.50, 18, 'artesanal', '/img/pan_artesanal.png', TRUE, 'Wed Aug 05 2026 01:27:16 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO productos (id, nombre, descripcion, precio, stock, categoria, imagen, activo, fecha_creacion) VALUES (20, 'Pan Harina', 'Cuerno artesanal espolvoreado con harina, de corteza rústica y miga esponjosa.', 1.50, 50, 'artesanal', '/img/cuerno_harina.png', TRUE, 'Sat Aug 08 2026 20:33:09 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO productos (id, nombre, descripcion, precio, stock, categoria, imagen, activo, fecha_creacion) VALUES (21, 'brownie de chocolate', 'Deliciosos brownies de chocolate recién horneados.', 8.00, 13, 'reposteria', '/img/muffins_chocolate.jpg', TRUE, 'Sat Aug 08 2026 20:40:53 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO productos (id, nombre, descripcion, precio, stock, categoria, imagen, activo, fecha_creacion) VALUES (22, 'queque de chocolate con chispas', 'Esponjosa rosca de chocolate bañada en crema de fudge artesanal y chispas de chocolate crujientes.', 45.00, 8, 'reposteria', '/img/queque_chocolate.jpg', TRUE, 'Sat Aug 08 2026 20:40:53 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO productos (id, nombre, descripcion, precio, stock, categoria, imagen, activo, fecha_creacion) VALUES (25, 'torta de moka', 'Torta alta de celebración decorada con acabado degradado rosa, finos detalles en pan de oro y rosas frescas.', 180.00, 10, 'reposteria', '/img/torta_elegante.png', TRUE, 'Sat Aug 08 2026 20:46:50 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
SELECT setval('productos_id_seq', (SELECT MAX(id) FROM productos));

-- INSERTS: pedidos (44 registros)
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (8, 15, 'entregado', 6.00, 'Efectivo', 'retiro', NULL, NULL, NULL, NULL, 'Tue Aug 04 2026 20:06:15 GMT-0400 (hora de Bolivia)', 'Tue Aug 04 2026 20:07:29 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (9, 18, 'entregado', 3.00, 'efectivo', 'retiro', NULL, NULL, NULL, NULL, 'Tue Aug 04 2026 20:24:41 GMT-0400 (hora de Bolivia)', 'Wed Aug 05 2026 00:47:51 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (10, 15, 'entregado', 25.75, 'Efectivo', 'retiro', NULL, NULL, NULL, NULL, 'Tue Aug 04 2026 20:25:18 GMT-0400 (hora de Bolivia)', 'Tue Aug 04 2026 20:25:57 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (13, 15, 'entregado', 12.50, 'Efectivo', 'retiro', NULL, NULL, NULL, NULL, 'Wed Aug 05 2026 00:46:12 GMT-0400 (hora de Bolivia)', 'Wed Aug 05 2026 01:08:36 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (16, 15, 'entregado', 6.50, 'Efectivo', 'retiro', NULL, NULL, NULL, NULL, 'Wed Aug 05 2026 01:01:24 GMT-0400 (hora de Bolivia)', 'Wed Aug 05 2026 01:08:56 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (17, 15, 'entregado', 8.50, 'Efectivo', 'retiro', NULL, NULL, NULL, NULL, 'Wed Aug 05 2026 01:07:26 GMT-0400 (hora de Bolivia)', 'Wed Aug 05 2026 02:04:10 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (18, 15, 'pendiente', 3.50, 'Efectivo', 'retiro', NULL, NULL, NULL, NULL, 'Wed Aug 05 2026 01:30:15 GMT-0400 (hora de Bolivia)', 'Wed Aug 05 2026 01:30:15 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (19, 15, 'pendiente', 6.50, 'Efectivo', 'retiro', NULL, NULL, NULL, NULL, 'Wed Aug 05 2026 01:49:46 GMT-0400 (hora de Bolivia)', 'Wed Aug 05 2026 01:49:46 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (20, 15, 'pendiente', 7.50, 'Efectivo', 'delivery', NULL, NULL, NULL, '[Delivery: hoy 08-09]', 'Wed Aug 05 2026 02:03:05 GMT-0400 (hora de Bolivia)', 'Wed Aug 05 2026 02:03:05 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (21, 15, 'pendiente', 6.50, 'Efectivo', 'retiro', NULL, NULL, NULL, NULL, 'Wed Aug 05 2026 02:07:48 GMT-0400 (hora de Bolivia)', 'Wed Aug 05 2026 02:07:48 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (22, 15, 'pendiente', 19.00, 'Código QR', 'delivery', NULL, NULL, NULL, '[Delivery: hoy 16-17]', 'Wed Aug 05 2026 02:09:01 GMT-0400 (hora de Bolivia)', 'Wed Aug 05 2026 02:09:01 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (23, 15, 'pendiente', 10.50, 'Efectivo', 'delivery', NULL, NULL, NULL, '[Delivery: hoy 08-09]', 'Wed Aug 05 2026 09:22:40 GMT-0400 (hora de Bolivia)', 'Wed Aug 05 2026 09:22:40 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (24, 15, 'entregado', 7.50, 'Efectivo', 'delivery', NULL, NULL, NULL, '[Delivery: hoy 08-09]', 'Wed Aug 05 2026 10:35:02 GMT-0400 (hora de Bolivia)', 'Wed Aug 05 2026 10:35:38 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (25, 15, 'pendiente', 11.00, 'Código QR', 'retiro', NULL, NULL, NULL, NULL, 'Wed Aug 05 2026 10:57:16 GMT-0400 (hora de Bolivia)', 'Wed Aug 05 2026 10:57:16 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (26, 15, 'en_preparacion', 13.00, 'Efectivo', 'delivery', NULL, NULL, NULL, '[Delivery: hoy 08-09]', 'Wed Aug 05 2026 11:07:40 GMT-0400 (hora de Bolivia)', 'Sat Aug 08 2026 16:41:57 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (27, 15, 'entregado', 6.50, 'Efectivo', 'retiro', NULL, NULL, NULL, NULL, 'Sat Aug 08 2026 16:12:17 GMT-0400 (hora de Bolivia)', 'Sat Aug 08 2026 16:41:18 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (28, 15, 'entregado', 7.50, 'Efectivo', 'delivery', NULL, NULL, NULL, '[Delivery: hoy 08-09]', 'Sat Aug 08 2026 16:12:57 GMT-0400 (hora de Bolivia)', 'Sat Aug 08 2026 16:37:28 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (29, 15, 'entregado', 7.50, 'Código QR', 'delivery', NULL, NULL, NULL, '[Delivery: hoy 08-09]', 'Sat Aug 08 2026 16:13:49 GMT-0400 (hora de Bolivia)', 'Sat Aug 08 2026 16:38:41 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (30, 15, 'entregado', 6.50, 'Código QR', 'delivery', NULL, NULL, NULL, '[Delivery: hoy 08-09]', 'Sat Aug 08 2026 16:24:51 GMT-0400 (hora de Bolivia)', 'Sat Aug 08 2026 16:37:31 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (31, 15, 'entregado', 7.50, 'Efectivo', 'retiro', NULL, NULL, NULL, NULL, 'Sat Aug 08 2026 16:27:30 GMT-0400 (hora de Bolivia)', 'Sat Aug 08 2026 16:37:33 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (32, 15, 'entregado', 7.50, 'Efectivo', 'delivery', NULL, NULL, NULL, '[Delivery: hoy 08-09 | Ubicación: Calle Bolivar, Palmar Chico, Yacuíba, Gran Chaco, Tarija, Bolivia]', 'Sat Aug 08 2026 16:34:30 GMT-0400 (hora de Bolivia)', 'Sat Aug 08 2026 16:37:35 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (33, 15, 'entregado', 14.50, 'Efectivo', 'retiro', NULL, NULL, NULL, NULL, 'Sat Aug 08 2026 16:36:10 GMT-0400 (hora de Bolivia)', 'Sat Aug 08 2026 16:37:55 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (34, 15, 'entregado', 7.50, 'Efectivo', 'retiro', NULL, NULL, NULL, NULL, 'Sat Aug 08 2026 20:17:17 GMT-0400 (hora de Bolivia)', 'Sat Aug 08 2026 23:12:35 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (35, 15, 'entregado', 244.25, 'Efectivo', 'delivery', NULL, NULL, NULL, '[Delivery: hoy 16-17 | Ubicación: Calle Bolivar, Palmar Chico, Yacuíba, Gran Chaco, Tarija, Bolivia]', 'Sat Aug 08 2026 20:58:58 GMT-0400 (hora de Bolivia)', 'Sat Aug 08 2026 22:59:28 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (36, 15, 'entregado', 199.00, 'Código QR', 'delivery', NULL, NULL, NULL, '[Delivery: manana 09-10 | Ubicación: Calle Bolivar, Palmar Chico, Yacuíba, Gran Chaco, Tarija, Bolivia]', 'Sat Aug 08 2026 21:09:47 GMT-0400 (hora de Bolivia)', 'Sat Aug 08 2026 22:59:18 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (37, 1, 'entregado', 1.00, 'Efectivo', 'delivery', '2026-08-09', '10-11', 'Av. Las Am�ricas #450, Equipetrol', 'Prueba agendamiento', 'Sat Aug 08 2026 22:44:25 GMT-0400 (hora de Bolivia)', 'Sat Aug 08 2026 22:58:49 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (38, 15, 'entregado', 47.25, 'Efectivo', 'delivery', '2026-08-08', '16-17', 'Calle Bolivar, Palmar Chico, Yacuíba, Gran Chaco, Tarija, Bolivia', NULL, 'Sat Aug 08 2026 23:01:15 GMT-0400 (hora de Bolivia)', 'Sat Aug 08 2026 23:12:38 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (39, 15, 'entregado', 14.50, 'Efectivo', 'retiro', NULL, NULL, NULL, NULL, 'Sat Aug 08 2026 23:05:15 GMT-0400 (hora de Bolivia)', 'Sat Aug 08 2026 23:10:53 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (40, 15, 'pendiente', 12.50, 'Efectivo', 'delivery', '2026-08-08', '08-09', 'Calle Bolivar, Palmar Chico, Yacuíba, Gran Chaco, Tarija, Bolivia', NULL, 'Sat Aug 08 2026 23:11:56 GMT-0400 (hora de Bolivia)', 'Sat Aug 08 2026 23:11:56 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (41, 15, 'pendiente', 38.00, 'Efectivo', 'delivery', '2026-08-08', '16-17', 'Calle Bolivar, Palmar Chico, Yacuíba, Gran Chaco, Tarija, Bolivia', NULL, 'Sat Aug 08 2026 23:13:38 GMT-0400 (hora de Bolivia)', 'Sat Aug 08 2026 23:13:38 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (44, 24, 'entregado', 27.00, 'Código QR', 'retiro', NULL, NULL, NULL, '[VENTA MOSTRADOR] hola', 'Sat Aug 08 2026 23:36:29 GMT-0400 (hora de Bolivia)', 'Sat Aug 08 2026 23:36:29 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (45, 24, 'entregado', 40.00, 'Código QR', 'retiro', NULL, NULL, NULL, '[VENTA MOSTRADOR]', 'Sat Aug 08 2026 23:37:56 GMT-0400 (hora de Bolivia)', 'Sat Aug 08 2026 23:37:56 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (46, 15, 'pendiente', 16.50, 'Efectivo', 'retiro', NULL, NULL, NULL, NULL, 'Sun Aug 09 2026 21:17:20 GMT-0400 (hora de Bolivia)', 'Sun Aug 09 2026 21:17:20 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (47, 15, 'pendiente', 52.50, 'Efectivo', 'delivery', '2026-08-09', '11-12', 'Calle Bolivar, Palmar Chico, Yacuíba, Gran Chaco, Tarija, Bolivia', NULL, 'Sun Aug 09 2026 21:18:17 GMT-0400 (hora de Bolivia)', 'Sun Aug 09 2026 21:18:17 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (48, 24, 'entregado', 5.50, 'Efectivo', 'retiro', NULL, NULL, NULL, '[VENTA MOSTRADOR]', 'Sun Aug 09 2026 21:19:27 GMT-0400 (hora de Bolivia)', 'Sun Aug 09 2026 21:19:27 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (49, 24, 'entregado', 8.00, 'Código QR', 'retiro', NULL, NULL, NULL, '[VENTA MOSTRADOR]', 'Sun Aug 09 2026 21:53:09 GMT-0400 (hora de Bolivia)', 'Sun Aug 09 2026 21:53:09 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (50, 15, 'entregado', 13.00, 'Código QR', 'delivery', '2026-08-10', '09-10', 'Calle Bolivar, Palmar Chico, Yacuíba, Gran Chaco, Tarija, Bolivia', NULL, 'Sun Aug 09 2026 21:54:52 GMT-0400 (hora de Bolivia)', 'Mon Aug 10 2026 22:10:23 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (51, 15, 'entregado', 4.50, 'Código QR', 'delivery', '2026-08-10', '08-09', 'RN9: Villamontes-Yacuiba, Campo Grande, Yacuíba, Gran Chaco, Tarija, Bolivia', NULL, 'Mon Aug 10 2026 09:28:36 GMT-0400 (hora de Bolivia)', 'Mon Aug 10 2026 22:10:20 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (52, 15, 'entregado', 12.00, 'Código QR', 'delivery', '2026-08-10', '08-09', 'RN9: Villamontes-Yacuiba, Campo Grande, Yacuíba, Gran Chaco, Tarija, Bolivia', NULL, 'Mon Aug 10 2026 09:56:15 GMT-0400 (hora de Bolivia)', 'Mon Aug 10 2026 22:10:16 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (53, 15, 'entregado', 13.00, 'Efectivo', 'delivery', '2026-08-10', '08-09', 'Calle Bolivar, Palmar Chico, Yacuíba, Gran Chaco, Tarija, Bolivia', NULL, 'Mon Aug 10 2026 21:51:40 GMT-0400 (hora de Bolivia)', 'Mon Aug 10 2026 22:10:14 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (54, 24, 'entregado', 85.00, 'Código QR', 'retiro', NULL, NULL, NULL, '[VENTA MOSTRADOR]', 'Mon Aug 10 2026 21:56:49 GMT-0400 (hora de Bolivia)', 'Mon Aug 10 2026 21:56:49 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (55, 24, 'entregado', 16.00, 'Código QR', 'retiro', NULL, NULL, NULL, '[VENTA MOSTRADOR]', 'Mon Aug 10 2026 22:01:38 GMT-0400 (hora de Bolivia)', 'Mon Aug 10 2026 22:01:38 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (56, 24, 'entregado', 15.00, 'Efectivo', 'retiro', NULL, NULL, NULL, '[VENTA MOSTRADOR]', 'Mon Aug 10 2026 22:09:06 GMT-0400 (hora de Bolivia)', 'Mon Aug 10 2026 22:09:06 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
INSERT INTO pedidos (id, usuario_id, estado, total, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, notas, fecha_pedido, fecha_actualizacion) VALUES (57, 15, 'pendiente', 548.00, 'Código QR', 'delivery', '2026-08-10', '09-10', 'Calle La Paz, Palmar Chico, Yacuíba, Gran Chaco, Tarija, Bolivia', NULL, 'Mon Aug 10 2026 22:12:19 GMT-0400 (hora de Bolivia)', 'Mon Aug 10 2026 22:12:19 GMT-0400 (hora de Bolivia)') ON CONFLICT (id) DO NOTHING;
SELECT setval('pedidos_id_seq', (SELECT MAX(id) FROM pedidos));

-- INSERTS: detalle_pedidos (119 registros)
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (21, 8, 4, 1, 2.00, 2.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (22, 8, 8, 1, 4.00, 4.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (23, 9, 1, 2, 1.50, 3.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (24, 10, 1, 1, 1.50, 1.50) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (25, 10, 2, 1, 1.00, 1.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (26, 10, 3, 1, 1.25, 1.25) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (27, 10, 6, 1, 18.00, 18.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (28, 10, 8, 1, 4.00, 4.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (31, 13, 4, 1, 2.00, 2.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (32, 13, 7, 1, 2.50, 2.50) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (33, 13, 8, 2, 4.00, 8.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (36, 16, 7, 1, 2.50, 2.50) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (37, 16, 8, 1, 4.00, 4.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (38, 17, 4, 1, 2.00, 2.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (39, 17, 7, 1, 2.50, 2.50) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (40, 17, 8, 1, 4.00, 4.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (41, 18, 7, 1, 2.50, 2.50) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (42, 18, 12, 1, 1.00, 1.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (43, 19, 7, 1, 2.50, 2.50) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (44, 19, 8, 1, 4.00, 4.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (45, 20, 7, 1, 2.50, 2.50) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (46, 20, 8, 1, 4.00, 4.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (47, 20, 12, 1, 1.00, 1.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (48, 21, 7, 1, 2.50, 2.50) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (49, 21, 8, 1, 4.00, 4.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (50, 22, 4, 4, 2.00, 8.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (51, 22, 5, 1, 1.00, 1.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (52, 22, 8, 2, 4.00, 8.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (53, 22, 10, 2, 1.00, 2.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (54, 23, 7, 1, 2.50, 2.50) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (55, 23, 8, 1, 4.00, 4.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (56, 23, 12, 1, 1.00, 1.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (57, 23, 13, 1, 3.00, 3.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (58, 24, 7, 1, 2.50, 2.50) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (59, 24, 8, 1, 4.00, 4.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (60, 24, 12, 1, 1.00, 1.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (61, 25, 7, 1, 2.50, 2.50) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (62, 25, 8, 1, 4.00, 4.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (63, 25, 12, 1, 1.00, 1.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (64, 25, 15, 1, 3.50, 3.50) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (65, 26, 7, 2, 2.50, 5.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (66, 26, 8, 2, 4.00, 8.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (67, 27, 7, 1, 2.50, 2.50) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (68, 27, 8, 1, 4.00, 4.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (69, 28, 7, 1, 2.50, 2.50) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (70, 28, 8, 1, 4.00, 4.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (71, 28, 12, 1, 1.00, 1.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (72, 29, 7, 1, 2.50, 2.50) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (73, 29, 8, 1, 4.00, 4.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (74, 29, 12, 1, 1.00, 1.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (75, 30, 7, 1, 2.50, 2.50) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (76, 30, 8, 1, 4.00, 4.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (77, 31, 7, 1, 2.50, 2.50) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (78, 31, 8, 1, 4.00, 4.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (79, 31, 12, 1, 1.00, 1.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (80, 32, 7, 1, 2.50, 2.50) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (81, 32, 8, 1, 4.00, 4.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (82, 32, 12, 1, 1.00, 1.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (83, 33, 1, 1, 1.50, 1.50) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (84, 33, 4, 1, 2.00, 2.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (85, 33, 7, 1, 2.50, 2.50) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (86, 33, 8, 1, 4.00, 4.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (87, 33, 12, 1, 1.00, 1.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (88, 33, 15, 1, 3.50, 3.50) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (89, 34, 7, 1, 2.50, 2.50) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (90, 34, 8, 1, 4.00, 4.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (91, 34, 12, 1, 1.00, 1.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (92, 35, 3, 1, 1.25, 1.25) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (93, 35, 6, 1, 18.00, 18.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (94, 35, 22, 1, 45.00, 45.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (95, 35, 25, 1, 180.00, 180.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (96, 36, 6, 1, 18.00, 18.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (97, 36, 10, 1, 1.00, 1.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (98, 36, 25, 1, 180.00, 180.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (99, 37, 5, 1, 1.00, 1.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (100, 38, 3, 1, 1.25, 1.25) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (101, 38, 9, 1, 1.00, 1.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (102, 38, 22, 1, 45.00, 45.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (103, 39, 7, 1, 2.50, 2.50) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (104, 39, 8, 1, 4.00, 4.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (105, 39, 21, 1, 8.00, 8.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (106, 40, 5, 1, 1.00, 1.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (107, 40, 9, 1, 1.00, 1.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (108, 40, 14, 1, 2.50, 2.50) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (109, 40, 21, 1, 8.00, 8.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (110, 41, 2, 1, 1.00, 1.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (111, 41, 6, 2, 18.00, 36.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (112, 41, 10, 1, 1.00, 1.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (115, 44, 8, 5, 4.00, 20.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (116, 44, 12, 7, 1.00, 7.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (117, 45, 21, 5, 8.00, 40.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (118, 46, 7, 1, 2.50, 2.50) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (119, 46, 8, 1, 4.00, 4.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (120, 46, 11, 1, 1.00, 1.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (121, 46, 12, 1, 1.00, 1.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (122, 46, 21, 1, 8.00, 8.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (123, 47, 7, 1, 2.50, 2.50) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (124, 47, 8, 1, 4.00, 4.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (125, 47, 9, 1, 1.00, 1.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (126, 47, 22, 1, 45.00, 45.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (127, 48, 7, 1, 2.50, 2.50) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (128, 48, 12, 3, 1.00, 3.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (129, 49, 12, 8, 1.00, 8.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (130, 50, 8, 1, 4.00, 4.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (131, 50, 10, 1, 1.00, 1.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (132, 50, 21, 1, 8.00, 8.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (133, 51, 4, 1, 2.00, 2.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (134, 51, 14, 1, 2.50, 2.50) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (135, 52, 8, 1, 4.00, 4.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (136, 52, 21, 1, 8.00, 8.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (137, 53, 8, 1, 4.00, 4.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (138, 53, 9, 1, 1.00, 1.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (139, 53, 21, 1, 8.00, 8.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (140, 54, 21, 5, 8.00, 40.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (141, 54, 22, 1, 45.00, 45.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (142, 55, 8, 4, 4.00, 16.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (143, 56, 14, 6, 2.50, 15.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (144, 57, 21, 1, 8.00, 8.00) ON CONFLICT (id) DO NOTHING;
INSERT INTO detalle_pedidos (id, pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (145, 57, 25, 3, 180.00, 540.00) ON CONFLICT (id) DO NOTHING;
SELECT setval('detalle_pedidos_id_seq', (SELECT MAX(id) FROM detalle_pedidos));

-- INSERTS: ventas (31 registros)
INSERT INTO ventas (id, numero_venta, cliente_id, pedido_id, fecha, total, metodo_pago, estado_pago) VALUES (3, 'VEN-00001', 15, 8, 'Tue Aug 04 2026 20:07:29 GMT-0400 (hora de Bolivia)', 6.00, 'Efectivo', 'Completado') ON CONFLICT (id) DO NOTHING;
INSERT INTO ventas (id, numero_venta, cliente_id, pedido_id, fecha, total, metodo_pago, estado_pago) VALUES (4, 'VEN-00002', 15, 10, 'Tue Aug 04 2026 20:25:57 GMT-0400 (hora de Bolivia)', 25.75, 'Efectivo', 'Completado') ON CONFLICT (id) DO NOTHING;
INSERT INTO ventas (id, numero_venta, cliente_id, pedido_id, fecha, total, metodo_pago, estado_pago) VALUES (5, 'VEN-00003', 15, 13, 'Wed Aug 05 2026 00:47:48 GMT-0400 (hora de Bolivia)', 12.50, 'Efectivo', 'Completado') ON CONFLICT (id) DO NOTHING;
INSERT INTO ventas (id, numero_venta, cliente_id, pedido_id, fecha, total, metodo_pago, estado_pago) VALUES (6, 'VEN-00004', 18, 9, 'Wed Aug 05 2026 00:47:51 GMT-0400 (hora de Bolivia)', 3.00, 'efectivo', 'Completado') ON CONFLICT (id) DO NOTHING;
INSERT INTO ventas (id, numero_venta, cliente_id, pedido_id, fecha, total, metodo_pago, estado_pago) VALUES (7, 'VEN-00005', 15, 16, 'Wed Aug 05 2026 01:08:56 GMT-0400 (hora de Bolivia)', 6.50, 'Efectivo', 'Completado') ON CONFLICT (id) DO NOTHING;
INSERT INTO ventas (id, numero_venta, cliente_id, pedido_id, fecha, total, metodo_pago, estado_pago) VALUES (8, 'VEN-00006', 15, 17, 'Wed Aug 05 2026 01:08:59 GMT-0400 (hora de Bolivia)', 8.50, 'Efectivo', 'Completado') ON CONFLICT (id) DO NOTHING;
INSERT INTO ventas (id, numero_venta, cliente_id, pedido_id, fecha, total, metodo_pago, estado_pago) VALUES (9, 'VEN-00007', 15, 24, 'Wed Aug 05 2026 10:35:38 GMT-0400 (hora de Bolivia)', 7.50, 'Efectivo', 'Completado') ON CONFLICT (id) DO NOTHING;
INSERT INTO ventas (id, numero_venta, cliente_id, pedido_id, fecha, total, metodo_pago, estado_pago) VALUES (10, 'VEN-00008', 15, 29, 'Sat Aug 08 2026 16:37:23 GMT-0400 (hora de Bolivia)', 7.50, 'Código QR', 'Completado') ON CONFLICT (id) DO NOTHING;
INSERT INTO ventas (id, numero_venta, cliente_id, pedido_id, fecha, total, metodo_pago, estado_pago) VALUES (11, 'VEN-00009', 15, 28, 'Sat Aug 08 2026 16:37:28 GMT-0400 (hora de Bolivia)', 7.50, 'Efectivo', 'Completado') ON CONFLICT (id) DO NOTHING;
INSERT INTO ventas (id, numero_venta, cliente_id, pedido_id, fecha, total, metodo_pago, estado_pago) VALUES (12, 'VEN-00010', 15, 30, 'Sat Aug 08 2026 16:37:31 GMT-0400 (hora de Bolivia)', 6.50, 'Código QR', 'Completado') ON CONFLICT (id) DO NOTHING;
INSERT INTO ventas (id, numero_venta, cliente_id, pedido_id, fecha, total, metodo_pago, estado_pago) VALUES (13, 'VEN-00011', 15, 31, 'Sat Aug 08 2026 16:37:33 GMT-0400 (hora de Bolivia)', 7.50, 'Efectivo', 'Completado') ON CONFLICT (id) DO NOTHING;
INSERT INTO ventas (id, numero_venta, cliente_id, pedido_id, fecha, total, metodo_pago, estado_pago) VALUES (14, 'VEN-00012', 15, 32, 'Sat Aug 08 2026 16:37:35 GMT-0400 (hora de Bolivia)', 7.50, 'Efectivo', 'Completado') ON CONFLICT (id) DO NOTHING;
INSERT INTO ventas (id, numero_venta, cliente_id, pedido_id, fecha, total, metodo_pago, estado_pago) VALUES (15, 'VEN-00013', 15, 33, 'Sat Aug 08 2026 16:37:55 GMT-0400 (hora de Bolivia)', 14.50, 'Efectivo', 'Completado') ON CONFLICT (id) DO NOTHING;
INSERT INTO ventas (id, numero_venta, cliente_id, pedido_id, fecha, total, metodo_pago, estado_pago) VALUES (16, 'VEN-00014', 15, 27, 'Sat Aug 08 2026 16:41:18 GMT-0400 (hora de Bolivia)', 6.50, 'Efectivo', 'Completado') ON CONFLICT (id) DO NOTHING;
INSERT INTO ventas (id, numero_venta, cliente_id, pedido_id, fecha, total, metodo_pago, estado_pago) VALUES (17, 'VEN-00015', 1, 37, 'Sat Aug 08 2026 22:58:49 GMT-0400 (hora de Bolivia)', 1.00, 'Efectivo', 'Completado') ON CONFLICT (id) DO NOTHING;
INSERT INTO ventas (id, numero_venta, cliente_id, pedido_id, fecha, total, metodo_pago, estado_pago) VALUES (18, 'VEN-00016', 15, 36, 'Sat Aug 08 2026 22:59:18 GMT-0400 (hora de Bolivia)', 199.00, 'Código QR', 'Completado') ON CONFLICT (id) DO NOTHING;
INSERT INTO ventas (id, numero_venta, cliente_id, pedido_id, fecha, total, metodo_pago, estado_pago) VALUES (19, 'VEN-00017', 15, 35, 'Sat Aug 08 2026 22:59:28 GMT-0400 (hora de Bolivia)', 244.25, 'Efectivo', 'Completado') ON CONFLICT (id) DO NOTHING;
INSERT INTO ventas (id, numero_venta, cliente_id, pedido_id, fecha, total, metodo_pago, estado_pago) VALUES (20, 'VEN-00018', 15, 39, 'Sat Aug 08 2026 23:10:53 GMT-0400 (hora de Bolivia)', 14.50, 'Efectivo', 'Completado') ON CONFLICT (id) DO NOTHING;
INSERT INTO ventas (id, numero_venta, cliente_id, pedido_id, fecha, total, metodo_pago, estado_pago) VALUES (21, 'VEN-00019', 15, 34, 'Sat Aug 08 2026 23:12:35 GMT-0400 (hora de Bolivia)', 7.50, 'Efectivo', 'Completado') ON CONFLICT (id) DO NOTHING;
INSERT INTO ventas (id, numero_venta, cliente_id, pedido_id, fecha, total, metodo_pago, estado_pago) VALUES (22, 'VEN-00020', 15, 38, 'Sat Aug 08 2026 23:12:38 GMT-0400 (hora de Bolivia)', 47.25, 'Efectivo', 'Completado') ON CONFLICT (id) DO NOTHING;
INSERT INTO ventas (id, numero_venta, cliente_id, pedido_id, fecha, total, metodo_pago, estado_pago) VALUES (25, 'VEN-00021', 24, 44, 'Sat Aug 08 2026 23:36:29 GMT-0400 (hora de Bolivia)', 27.00, 'Código QR', 'Completado') ON CONFLICT (id) DO NOTHING;
INSERT INTO ventas (id, numero_venta, cliente_id, pedido_id, fecha, total, metodo_pago, estado_pago) VALUES (26, 'VEN-00022', 24, 45, 'Sat Aug 08 2026 23:37:56 GMT-0400 (hora de Bolivia)', 40.00, 'Código QR', 'Completado') ON CONFLICT (id) DO NOTHING;
INSERT INTO ventas (id, numero_venta, cliente_id, pedido_id, fecha, total, metodo_pago, estado_pago) VALUES (27, 'VEN-00023', 24, 48, 'Sun Aug 09 2026 21:19:28 GMT-0400 (hora de Bolivia)', 5.50, 'Efectivo', 'Completado') ON CONFLICT (id) DO NOTHING;
INSERT INTO ventas (id, numero_venta, cliente_id, pedido_id, fecha, total, metodo_pago, estado_pago) VALUES (28, 'VEN-00024', 24, 49, 'Sun Aug 09 2026 21:53:09 GMT-0400 (hora de Bolivia)', 8.00, 'Código QR', 'Completado') ON CONFLICT (id) DO NOTHING;
INSERT INTO ventas (id, numero_venta, cliente_id, pedido_id, fecha, total, metodo_pago, estado_pago) VALUES (29, 'VEN-00025', 24, 54, 'Mon Aug 10 2026 21:56:49 GMT-0400 (hora de Bolivia)', 85.00, 'Código QR', 'Completado') ON CONFLICT (id) DO NOTHING;
INSERT INTO ventas (id, numero_venta, cliente_id, pedido_id, fecha, total, metodo_pago, estado_pago) VALUES (30, 'VEN-00026', 24, 55, 'Mon Aug 10 2026 22:01:38 GMT-0400 (hora de Bolivia)', 16.00, 'Código QR', 'Completado') ON CONFLICT (id) DO NOTHING;
INSERT INTO ventas (id, numero_venta, cliente_id, pedido_id, fecha, total, metodo_pago, estado_pago) VALUES (31, 'VEN-00027', 24, 56, 'Mon Aug 10 2026 22:09:06 GMT-0400 (hora de Bolivia)', 15.00, 'Efectivo', 'Completado') ON CONFLICT (id) DO NOTHING;
INSERT INTO ventas (id, numero_venta, cliente_id, pedido_id, fecha, total, metodo_pago, estado_pago) VALUES (32, 'VEN-00028', 15, 53, 'Mon Aug 10 2026 22:10:14 GMT-0400 (hora de Bolivia)', 13.00, 'Efectivo', 'Completado') ON CONFLICT (id) DO NOTHING;
INSERT INTO ventas (id, numero_venta, cliente_id, pedido_id, fecha, total, metodo_pago, estado_pago) VALUES (33, 'VEN-00029', 15, 52, 'Mon Aug 10 2026 22:10:16 GMT-0400 (hora de Bolivia)', 12.00, 'Código QR', 'Completado') ON CONFLICT (id) DO NOTHING;
INSERT INTO ventas (id, numero_venta, cliente_id, pedido_id, fecha, total, metodo_pago, estado_pago) VALUES (34, 'VEN-00030', 15, 51, 'Mon Aug 10 2026 22:10:20 GMT-0400 (hora de Bolivia)', 4.50, 'Código QR', 'Completado') ON CONFLICT (id) DO NOTHING;
INSERT INTO ventas (id, numero_venta, cliente_id, pedido_id, fecha, total, metodo_pago, estado_pago) VALUES (35, 'VEN-00031', 15, 50, 'Mon Aug 10 2026 22:10:23 GMT-0400 (hora de Bolivia)', 13.00, 'Código QR', 'Completado') ON CONFLICT (id) DO NOTHING;
SELECT setval('ventas_id_seq', (SELECT MAX(id) FROM ventas));

