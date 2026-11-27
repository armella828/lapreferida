import nbformat as nbf
from pathlib import Path

nb = nbf.v4.new_notebook()
cells = []
cells.append(nbf.v4.new_markdown_cell('# Analisis de datos - Panaderia La Preferida\nDataset de 3 meses (04/08/2026 - 03/11/2026).'))
cells.append(nbf.v4.new_code_cell("import joblib\nimport pandas as pd\nfrom pathlib import Path\nfrom sklearn.ensemble import RandomForestRegressor\nfrom sklearn.metrics import mean_absolute_error, mean_squared_error\nDATA=Path('datos_3_meses')\npedidos=pd.read_csv(DATA/'pedidos.csv', encoding='utf-8-sig')\ndetalles=pd.read_csv(DATA/'detalle_pedidos.csv', encoding='utf-8-sig')\nproductos=pd.read_csv(DATA/'productos.csv', encoding='utf-8-sig')\nventas=pd.read_csv(DATA/'ventas.csv', encoding='utf-8-sig')\npedidos['fecha']=pd.to_datetime(pedidos['fecha_pedido'].str.slice(0,24), format='%a %b %d %Y %H:%M:%S')\nventas['fecha']=pd.to_datetime(ventas['fecha'].str.slice(0,24), format='%a %b %d %Y %H:%M:%S')\nprint(len(pedidos), len(detalles), len(ventas))"))
cells.append(nbf.v4.new_markdown_cell('## 1. Resumen general'))
cells.append(nbf.v4.new_code_cell("print('Pedidos:',len(pedidos),'Ventas:',len(ventas))\nprint('Ingresos:',round(ventas['total'].sum(),2))\nprint('Ticket promedio:',round(ventas['total'].mean(),2))\nprint('Descuento total:',round(ventas['descuento'].sum(),2))"))
cells.append(nbf.v4.new_markdown_cell('## 2. Demanda diaria por producto'))
cells.append(nbf.v4.new_code_cell("df=detalles.merge(pedidos[['id','fecha']],left_on='pedido_id',right_on='id',how='left')\ndf['dia']=df['fecha'].dt.date\ndemanda=df.groupby(['dia','producto_id'])['cantidad'].sum().reset_index()\ndemanda.head(10)"))
cells.append(nbf.v4.new_markdown_cell('## 3. Horas pico'))
cells.append(nbf.v4.new_code_cell("picos=pedidos.groupby([pedidos['fecha'].dt.day_name(),pedidos['fecha'].dt.hour]).size().sort_values(ascending=False).head(10)\npicos"))
cells.append(nbf.v4.new_markdown_cell('## 4. Entrenamiento del modelo'))
cells.append(nbf.v4.new_code_cell("pedidos=pedidos[pedidos['estado']!='cancelado']\ndetalles=detalles.merge(pedidos[['id','fecha']],left_on='pedido_id',right_on='id',how='left')\ndetalles['dia']=detalles['fecha'].dt.date\ndaily=detalles.groupby(['dia','producto_id'])['cantidad'].sum().reset_index()\nall_days=pd.date_range(pedidos['fecha'].min().date(),pedidos['fecha'].max().date()).date\ngrid=pd.MultiIndex.from_product([all_days,productos['id']],names=['dia','producto_id']).to_frame(index=False)\ndata=grid.merge(daily,on=['dia','producto_id'],how='left').fillna({'cantidad':0})\ndata=data.merge(productos[['id','precio','categoria']].rename(columns={'id':'producto_id'}),on='producto_id',how='left')\ndata['dia_semana']=pd.to_datetime(data['dia']).dt.day_of_week\ndata['tendencia']=(pd.to_datetime(data['dia'])-pd.to_datetime(data['dia']).min()).dt.days\nX=pd.get_dummies(data[['precio','dia_semana','tendencia','categoria']],columns=['categoria'])\ny=data['cantidad']\ncutoff=pd.to_datetime(data['dia']).max()-pd.Timedelta(days=13)\ntrain=pd.to_datetime(data['dia'])<=cutoff\nmodelo=RandomForestRegressor(n_estimators=60,random_state=42,n_jobs=1)\nmodelo.fit(X[train],y[train])\npred=modelo.predict(X[~train])\nprint('MAE',round(mean_absolute_error(y[~train],pred),3))\nprint('RMSE',round(mean_squared_error(y[~train],pred)**0.5,3))\njoblib.dump({'modelo':modelo,'columnas':X.columns.tolist()},'modelo_demanda.joblib')"))
cells.append(nbf.v4.new_markdown_cell('## 5. Conclusión\nEl modelo estima la demanda diaria por producto y se consume desde el dashboard administrador mediante /api/analytics/resumen.'))
nb['cells'] = cells
nb.metadata['kernelspec'] = {'display_name': 'Python 3', 'language': 'python', 'name': 'python3'}
nbf.write(nb, Path(__file__).resolve().parents[1] / 'analisis' / 'analisis_panaderia.ipynb')
print('notebook listo')
