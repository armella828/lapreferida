import joblib
import pandas as pd
from pathlib import Path
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error

BASE = Path(__file__).resolve().parent
DATA = BASE / 'datos_3_meses'

pedidos = pd.read_csv(DATA / 'pedidos.csv', encoding='utf-8-sig')
detalles = pd.read_csv(DATA / 'detalle_pedidos.csv', encoding='utf-8-sig')
productos = pd.read_csv(DATA / 'productos.csv', encoding='utf-8-sig')

pedidos['fecha'] = pd.to_datetime(pedidos['fecha_pedido'].str.slice(0, 24), format='%a %b %d %Y %H:%M:%S')
pedidos = pedidos[pedidos['estado'] != 'cancelado']
detalles = detalles.merge(pedidos[['id', 'fecha']], left_on='pedido_id', right_on='id', how='left')
detalles['dia'] = detalles['fecha'].dt.date
daily = detalles.groupby(['dia', 'producto_id'])['cantidad'].sum().reset_index()

all_days = pd.date_range(pedidos['fecha'].min().date(), pedidos['fecha'].max().date()).date
grid = pd.MultiIndex.from_product([all_days, productos['id']], names=['dia', 'producto_id']).to_frame(index=False)
data = grid.merge(daily, on=['dia', 'producto_id'], how='left').fillna({'cantidad': 0})
data = data.merge(productos[['id', 'precio', 'categoria']].rename(columns={'id': 'producto_id'}), on='producto_id', how='left')
data['dia_semana'] = pd.to_datetime(data['dia']).dt.day_of_week
data['tendencia'] = (pd.to_datetime(data['dia']) - pd.to_datetime(data['dia']).min()).dt.days

X = pd.get_dummies(data[['precio', 'dia_semana', 'tendencia', 'categoria']], columns=['categoria'])
y = data['cantidad']
cutoff = pd.to_datetime(data['dia']).max() - pd.Timedelta(days=13)
train = pd.to_datetime(data['dia']) <= cutoff

model = RandomForestRegressor(n_estimators=60, random_state=42, n_jobs=1)
model.fit(X[train], y[train])
prediction = model.predict(X[~train])
mae = mean_absolute_error(y[~train], prediction)
rmse = mean_squared_error(y[~train], prediction) ** 0.5

joblib.dump({'modelo': model, 'columnas': X.columns.tolist()}, BASE / 'modelo_demanda.joblib')
print(f'modelo guardado: MAE {mae:.3f}, RMSE {rmse:.3f}')
