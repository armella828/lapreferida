import csv
import json
import math
import statistics
from collections import defaultdict
from datetime import datetime, timedelta
from pathlib import Path

import joblib
import pandas as pd

BASE = Path(__file__).resolve().parent
DATA = BASE / 'datos_3_meses'


def read_csv(name):
    with open(DATA / name, encoding='utf-8-sig', newline='') as f:
        return list(csv.DictReader(f))


def parse_date(value):
    return datetime.strptime(value[:24], '%a %b %d %Y %H:%M:%S')


pedidos = read_csv('pedidos.csv')
detalles = read_csv('detalle_pedidos.csv')
productos = read_csv('productos.csv')
usuarios = read_csv('usuarios.csv')
ventas = read_csv('ventas.csv')

orders = {r['id']: r for r in pedidos}
product_names = {r['id']: r['nombre'] for r in productos}
productos_by_id = {r['id']: r for r in productos}
stocks = {r['id']: int(float(r['stock'])) for r in productos}
active_products = {r['id'] for r in productos if r['activo'].lower() == 'true'}

start = min(parse_date(r['fecha_pedido']).date() for r in pedidos)
end = max(parse_date(r['fecha_pedido']).date() for r in pedidos)

modelo_path = BASE / 'modelo_demanda.joblib'
modelo_info = joblib.load(modelo_path) if modelo_path.exists() else None


def predecir_cantidad(producto_id, dia):
    if not modelo_info:
        return None
    fila = {columna: 0 for columna in modelo_info['columnas']}
    fila['precio'] = float(productos_by_id[producto_id]['precio'])
    fila['dia_semana'] = dia.weekday()
    fila['tendencia'] = (dia - start).days
    categoria = f"categoria_{productos_by_id[producto_id]['categoria']}"
    if categoria in fila:
        fila[categoria] = 1
    X_pred = pd.DataFrame([fila])[modelo_info['columnas']]
    return float(modelo_info['modelo'].predict(X_pred)[0])


daily = defaultdict(float)
for item in detalles:
    order = orders.get(item['pedido_id'])
    if not order or order['estado'] == 'cancelado':
        continue
    day = parse_date(order['fecha_pedido']).date()
    daily[(day, item['producto_id'])] += int(item['cantidad'])

train_end = start + timedelta(days=30)
train_by_weekday = defaultdict(list)
for (day, product_id), quantity in daily.items():
    if day <= train_end:
        train_by_weekday[(product_id, day.weekday())].append(quantity)

weekday_average = {key: statistics.mean(values) for key, values in train_by_weekday.items()}

errors = []
holdout_start = train_end + timedelta(days=1)
day_cursor = holdout_start
while day_cursor <= end:
    for product_id in active_products:
        predicted_modelo = predecir_cantidad(product_id, day_cursor)
        predicted = predicted_modelo if predicted_modelo is not None else weekday_average.get((product_id, day_cursor.weekday()), 0)
        actual = daily.get((day_cursor, product_id), 0)
        errors.append(abs(predicted - actual))
    day_cursor += timedelta(days=1)

mae = statistics.mean(errors) if errors else 0
rmse = math.sqrt(statistics.mean([e * e for e in errors])) if errors else 0

full_weekday = defaultdict(list)
for (day, product_id), quantity in daily.items():
    full_weekday[(product_id, day.weekday())].append(quantity)
full_average = {key: statistics.mean(values) for key, values in full_weekday.items()}

pronostico = []
forecast_day = end + timedelta(days=1)
for offset in range(7):
    day = forecast_day + timedelta(days=offset)
    for product_id in sorted(active_products):
        expected = predecir_cantidad(product_id, day)
        if expected is None:
            expected = full_average.get((product_id, day.weekday()), 0)
        pronostico.append({
            'producto': product_names.get(product_id, product_id),
            'fecha': day.isoformat(),
            'dia': ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'][day.weekday()],
            'cantidad': max(0, math.ceil(expected))
        })

last_week_start = end - timedelta(days=6)
last_week_demand = defaultdict(float)
for (day, product_id), quantity in daily.items():
    if day >= last_week_start:
        last_week_demand[product_id] += quantity / 7

reposicion = []
for product_id in sorted(active_products):
    demand = last_week_demand.get(product_id, 0)
    stock = stocks.get(product_id, 0)
    coverage = stock / demand if demand > 0 else 99
    if coverage <= 7:
        state = 'crítico'
    elif coverage <= 15:
        state = 'alto'
    else:
        state = 'normal'
    reposicion.append({
        'producto': product_names.get(product_id, product_id),
        'stock': stock,
        'demanda_diaria': round(demand, 2),
        'cobertura_dias': round(coverage, 1),
        'estado': state,
        'sugerencia': max(0, math.ceil(demand * 15 - stock))
    })
reposicion.sort(key=lambda x: (x['cobertura_dias'], x['producto']))

hour_counts = defaultdict(int)
for order in pedidos:
    when = parse_date(order['fecha_pedido'])
    hour_counts[(when.weekday(), when.hour)] += 1
peak_hours = [
    {
        'dia': ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'][weekday],
        'hora': f'{hour:02d}:00',
        'pedidos': count
    }
    for (weekday, hour), count in sorted(hour_counts.items(), key=lambda x: -x[1])[:12]
]

users_orders = defaultdict(list)
for order in pedidos:
    users_orders[order['usuario_id']].append(order)
for user_orders in users_orders.values():
    user_orders.sort(key=lambda r: parse_date(r['fecha_pedido']))

cohorts = {'con_descuento': [], 'sin_descuento': []}
for user in usuarios:
    if not user['email'].startswith('cliente.simulado.'):
        continue
    orders = users_orders.get(user['id'], [])
    if not orders:
        continue
    first = orders[0]
    cohort = 'con_descuento' if float(first['descuento']) > 0 else 'sin_descuento'
    window_end = parse_date(first['fecha_pedido']) + timedelta(days=30)
    within = [r for r in orders if parse_date(r['fecha_pedido']) <= window_end]
    cohorts[cohort].append({
        'recompro': len(within) > 1,
        'pedidos': len(within),
        'ingreso_neto': sum(float(r['total']) - float(r['descuento']) for r in within)
    })


def cohort_summary(rows):
    if not rows:
        return {'clientes': 0, 'recompra_pct': 0, 'pedidos_promedio': 0, 'ingreso_neto_promedio': 0}
    return {
        'clientes': len(rows),
        'recompra_pct': round(100 * sum(r['recompro'] for r in rows) / len(rows), 1),
        'pedidos_promedio': round(statistics.mean(r['pedidos'] for r in rows), 2),
        'ingreso_neto_promedio': round(statistics.mean(r['ingreso_neto'] for r in rows), 2)
    }


descuento_summary = {
    'con_descuento': cohort_summary(cohorts['con_descuento']),
    'sin_descuento': cohort_summary(cohorts['sin_descuento'])
}
with_discount = descuento_summary['con_descuento']['recompra_pct']
without_discount = descuento_summary['sin_descuento']['recompra_pct']
descuento_summary['diferencia_recompra_pct'] = round(with_discount - without_discount, 1)

clients_by_month = defaultdict(int)
for user in usuarios:
    if user['rol_id'] != '3' or user['email'] == 'mostrador@lapreferida.com':
        continue
    if parse_date(user['fecha_creacion']).date() < start:
        continue
    month = parse_date(user['fecha_creacion']).strftime('%Y-%m')
    clients_by_month[month] += 1
clientes_por_mes = [
    {'mes': month, 'clientes': clients_by_month[month]}
    for month in sorted(clients_by_month)
]

resultado = {
    'resumen': {
        'desde': start.isoformat(),
        'hasta': end.isoformat(),
        'dias': (end - start).days + 1,
        'pedidos': len(pedidos),
        'ventas': len(ventas),
        'ingresos': round(sum(float(r['total']) for r in ventas), 2),
        'ticket_promedio': round(statistics.mean(float(r['total']) for r in ventas), 2),
        'descuento_total': round(sum(float(r['descuento']) for r in ventas), 2)
    },
    'precision': {
        'mae': round(mae, 3),
        'rmse': round(rmse, 3),
        'dias_evaluados': (end - holdout_start).days + 1
    },
    'reposicion': reposicion,
    'pronostico': pronostico,
    'horas_pico': peak_hours,
    'descuento': descuento_summary,
    'clientes_por_mes': clientes_por_mes
}

with open(BASE / 'resultados.json', 'w', encoding='utf-8') as f:
    json.dump(resultado, f, ensure_ascii=False, indent=2)

print(f"resultados.json: {len(reposicion)} productos, {len(pronostico)} pronosticos, MAE {mae:.3f}")
