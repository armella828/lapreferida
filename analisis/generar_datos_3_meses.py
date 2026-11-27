import csv
import random
from datetime import datetime, timedelta
from pathlib import Path

random.seed(20261121)

BASE = Path(__file__).resolve().parents[2]
SRC = BASE / 'backend' / 'db_preferida'
OUT = Path(__file__).resolve().parent / 'datos_3_meses'
OUT.mkdir(parents=True, exist_ok=True)

DATE_FORMAT = '%a %b %d %Y %H:%M:%S GMT-0400 (hora de Bolivia)'


def read_csv(name):
    with open(SRC / name, encoding='utf-8-sig', newline='') as f:
        reader = csv.DictReader(f)
        return list(reader), reader.fieldnames


def write_csv(name, fieldnames, rows):
    with open(OUT / name, 'w', encoding='utf-8-sig', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames, lineterminator='\n', extrasaction='ignore')
        writer.writeheader()
        writer.writerows(rows)


def format_date(value):
    return value.strftime(DATE_FORMAT)


roles, roles_cols = read_csv('roles.csv')
usuarios, usuarios_cols = read_csv('usuarios.csv')
productos, productos_cols = read_csv('productos.csv')
pedidos, pedidos_cols = read_csv('pedidos.csv')
detalles, detalles_cols = read_csv('detalle_pedidos.csv')
ventas, ventas_cols = read_csv('ventas.csv')

pedidos_cols = pedidos_cols + ['subtotal', 'descuento']
ventas_cols = ventas_cols + ['subtotal', 'descuento']

for row in pedidos:
    row['subtotal'] = row['total']
    row['descuento'] = '0.00'
for row in ventas:
    row['subtotal'] = row['total']
    row['descuento'] = '0.00'

counter = {
    'pedido': max(int(r['id']) for r in pedidos) + 1,
    'detalle': max(int(r['id']) for r in detalles) + 1,
    'venta': max(int(r['id']) for r in ventas) + 1,
    'numero': max(int(r['numero_venta'].split('-')[1]) for r in ventas) + 1,
    'usuario': max(int(r['id']) for r in usuarios) + 1
}

existing_client_ids = [
    int(r['id']) for r in usuarios
    if r['rol_id'] == '3' and r['email'] != 'mostrador@lapreferida.com'
]

for i in range(40):
    uid = counter['usuario']
    counter['usuario'] += 1
    usuarios.append({
        'id': str(uid),
        'nombre': f'Cliente {i + 1}',
        'apellido': 'Frecuente',
        'email': f'cliente.regular.{uid}@example.com',
        'telefono': f'7{random.randint(1000000, 9999999)}',
        'rol_id': '3',
        'fecha_creacion': format_date(datetime(2026, 7, 1) + timedelta(days=i % 20))
    })
    existing_client_ids.append(uid)

product_pool = []
for p in productos:
    if p['activo'].lower() != 'true':
        continue
    weight = {'pan-dulce': 5, 'pan-salado': 5, 'artesanal': 4, 'reposteria': 3}.get(p['categoria'], 2)
    if float(p['precio']) > 50:
        weight = 1
    product_pool.append((p, weight))

start_date = datetime(2026, 8, 6)
end_date = datetime(2026, 11, 22)
weekday_weights = [0.8, 0.8, 0.9, 1.0, 1.3, 1.5, 1.2]
hour_choices = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]
hour_weights = [12, 14, 10, 6, 5, 5, 3, 3, 4, 4, 9, 11, 8, 3]
used_slots = set()

first_names = ['Ana', 'Luis', 'María', 'Carlos', 'Rosa', 'Jorge', 'Lucía', 'Pedro', 'Sofía', 'Diego', 'Elena', 'Mario']
last_names = ['Pérez', 'López', 'Ruiz', 'Torres', 'Vargas', 'Morales', 'Cruz', 'Arce', 'Quispe', 'Salvatierra', 'Peña', 'Céspedes']

new_users = []
for i in range(60):
    uid = counter['usuario']
    counter['usuario'] += 1
    first_day = start_date + timedelta(days=random.randint(0, (end_date - start_date).days - 1))
    created = first_day - timedelta(minutes=random.randint(10, 120))
    usuarios.append({
        'id': str(uid),
        'nombre': first_names[i % len(first_names)],
        'apellido': last_names[i % len(last_names)],
        'email': f'cliente.simulado.{uid}@example.com',
        'telefono': f'7{random.randint(1000000, 9999999)}',
        'rol_id': '3',
        'fecha_creacion': format_date(created)
    })
    new_users.append({'id': uid, 'treatment': i < 30, 'first_day': first_day})


def random_when(day):
    hour = random.choices(hour_choices, hour_weights)[0]
    return day.replace(hour=hour, minute=random.choice([0, 15, 30, 45]), second=random.randint(0, 59))


def add_order(usuario_id, when, first_order=False, treatment=False):
    key = (usuario_id, when.date())
    if key in used_slots:
        return
    used_slots.add(key)

    n_items = random.choices([1, 2, 3], [5, 4, 2])[0]
    chosen = random.choices([p for p, _ in product_pool], weights=[w for _, w in product_pool], k=n_items)
    detail_rows = []
    seen = set()
    for product in chosen:
        product_id = int(product['id'])
        if product_id in seen:
            continue
        seen.add(product_id)
        quantity = random.choices([1, 2, 3], [6, 3, 1])[0]
        unit_price = float(product['precio'])
        subtotal_item = round(unit_price * quantity, 2)
        detail_rows.append({
            'id': str(counter['detalle']),
            'pedido_id': str(counter['pedido']),
            'producto_id': str(product_id),
            'cantidad': str(quantity),
            'precio_unitario': f'{unit_price:.2f}',
            'subtotal': f'{subtotal_item:.2f}'
        })
        counter['detalle'] += 1

    subtotal = round(sum(float(d['subtotal']) for d in detail_rows), 2)
    descuento = round(subtotal * 0.10, 2) if first_order and treatment else 0.00
    total = round(subtotal - descuento, 2)
    estado = 'entregado' if random.random() < 0.88 else random.choice(['pendiente', 'cancelado'])
    metodo_pago = random.choices(['Efectivo', 'Código QR', 'Tarjeta'], [6, 3, 1])[0]
    tipo_entrega = random.choices(['retiro', 'delivery'], [7, 3])[0]
    direccion = 'Av. Banzer #123' if tipo_entrega == 'delivery' else ''
    fecha_entrega = when.strftime('%Y-%m-%d') if tipo_entrega == 'delivery' else ''
    hora_entrega = f'{when.hour:02d}:00 - {when.hour + 1:02d}:00' if tipo_entrega == 'delivery' else ''

    pedidos.append({
        'id': str(counter['pedido']),
        'usuario_id': str(usuario_id),
        'estado': estado,
        'total': f'{total:.2f}',
        'metodo_pago': metodo_pago,
        'tipo_entrega': tipo_entrega,
        'fecha_entrega': fecha_entrega,
        'hora_entrega': hora_entrega,
        'direccion': direccion,
        'notas': '',
        'fecha_pedido': format_date(when),
        'fecha_actualizacion': format_date(when + timedelta(minutes=random.randint(5, 60))),
        'subtotal': f'{subtotal:.2f}',
        'descuento': f'{descuento:.2f}'
    })
    detalles.extend(detail_rows)

    if estado == 'entregado':
        ventas.append({
            'id': str(counter['venta']),
            'numero_venta': f"VEN-{counter['numero']:05d}",
            'cliente_id': str(usuario_id),
            'pedido_id': str(counter['pedido']),
            'fecha': format_date(when + timedelta(minutes=random.randint(5, 40))),
            'total': f'{total:.2f}',
            'metodo_pago': metodo_pago,
            'estado_pago': 'Completado',
            'subtotal': f'{subtotal:.2f}',
            'descuento': f'{descuento:.2f}'
        })
        counter['numero'] += 1
        counter['venta'] += 1

    counter['pedido'] += 1


current = start_date
while current <= end_date:
    expected = max(1, round(25 * weekday_weights[current.weekday()] * random.uniform(0.8, 1.2)))
    for _ in range(expected):
        add_order(random.choice(existing_client_ids), random_when(current))
    current += timedelta(days=1)

for user in new_users:
    add_order(user['id'], random_when(user['first_day']), first_order=True, treatment=user['treatment'])
    for offset in range(1, 31):
        day = user['first_day'] + timedelta(days=offset)
        if day > end_date:
            break
        probability = 0.025 if user['treatment'] else 0.013
        if random.random() < probability:
            add_order(user['id'], random_when(day))

pedidos.sort(key=lambda r: int(r['id']))
detalles.sort(key=lambda r: int(r['id']))
ventas.sort(key=lambda r: int(r['id']))
usuarios.sort(key=lambda r: int(r['id']))

write_csv('roles.csv', roles_cols, roles)
write_csv('usuarios.csv', usuarios_cols, usuarios)
write_csv('productos.csv', productos_cols, productos)
write_csv('pedidos.csv', pedidos_cols, pedidos)
write_csv('detalle_pedidos.csv', detalles_cols, detalles)
write_csv('ventas.csv', ventas_cols, ventas)

summary = [
    '# Resumen de datos para análisis',
    '',
    'Período: 04/08/2026 - 22/11/2026 (3 meses / 111 días)',
    '',
    '| Tabla | Registros |',
    '|---|---|',
    f"| roles | {len(roles)} |",
    f"| usuarios | {len(usuarios)} |",
    f"| productos | {len(productos)} |",
    f"| pedidos | {len(pedidos)} |",
    f"| detalle_pedidos | {len(detalles)} |",
    f"| ventas | {len(ventas)} |",
    '',
    'Los registros agregados para completar el período son datos simulados generados',
    'con semilla fija. Los registros originales se conservan sin cambios.',
    'Las tablas pedidos y ventas incluyen las columnas',
    'subtotal y descuento.',
    ''
]
(OUT / 'RESUMEN.md').write_text('\n'.join(summary), encoding='utf-8')
