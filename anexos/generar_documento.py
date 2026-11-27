from pathlib import Path
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

ROOT = Path(__file__).resolve().parents[1]
CAPTURAS = ROOT / 'anexos' / 'capturas'
FIGURAS = ROOT / 'anexos' / 'figuras'
TEMPLATE = ROOT / 'FORMATO_PROYECTO_TALLER_II(1).docx'
OUTPUT = ROOT / 'Proyecto_Final_Taller_II_La_Preferida.docx'

doc = Document(TEMPLATE)
paras = list(doc.paragraphs)
tables = list(doc.tables)


def set_text(paragraph, text):
    for run in list(paragraph.runs):
        run._element.getparent().remove(run._element)
    paragraph.add_run(text)


def add_toc(paragraph):
    for run in list(paragraph.runs):
        run._element.getparent().remove(run._element)
    run = paragraph.add_run()
    begin = OxmlElement('w:fldChar')
    begin.set(qn('w:fldCharType'), 'begin')
    instruction = OxmlElement('w:instrText')
    instruction.set(qn('xml:space'), 'preserve')
    instruction.text = 'TOC \\o "1-3" \\h \\z \\u'
    separate = OxmlElement('w:fldChar')
    separate.set(qn('w:fldCharType'), 'separate')
    text = OxmlElement('w:t')
    text.text = 'Actualice el indice con clic derecho antes de entregar.'
    end = OxmlElement('w:fldChar')
    end.set(qn('w:fldCharType'), 'end')
    for element in (begin, instruction, separate, text, end):
        run._r.append(element)


def insert_before(reference, text, style=None):
    paragraph = doc.add_paragraph(text, style)
    element = paragraph._element
    element.getparent().remove(element)
    reference._element.addprevious(element)


for element in [p._element for p in paras[:12]] + [tables[0]._element]:
    element.getparent().remove(element)

heading_style = None
for style in doc.styles:
    if style.name == 'Normal':
        style.font.name = 'Times New Roman'
        style.font.size = Pt(12)
    if style.name == 'Heading 1':
        heading_style = style
        style.font.size = Pt(14)
        style.font.bold = True
        style.font.name = 'Times New Roman'

set_text(paras[18], 'Sistema web de gestión integral para la panadería y repostería «La Preferida»')
set_text(paras[19], '')
set_text(paras[20], 'Estudiante: Isaias Edmundo Armella')
set_text(paras[22], 'Fecha de entrega: 22 / 11 / 2026')
add_toc(paras[27])

set_text(paras[29], 'La panadería y repostería La Preferida, ubicada en Santa Cruz (Bolivia), atendía sus pedidos y ventas con anotaciones en papel, mensajería y memoria, lo que provocaba pérdida de información, demoras, errores en la facturación y quiebres de stock. Se desarrolló un sistema web de gestión con tres roles (administrador, empleado y cliente) que cubre catálogo, pedidos en línea, seguimiento en tiempo real, punto de venta, control de inventario, facturación en PDF, reportes en Excel y respaldos. El backend se construyó con Node.js, Express, Sequelize y PostgreSQL; el frontend con HTML, CSS, JavaScript y Vite, usando Socket.IO para notificaciones. Se entrenó un modelo de ciencia de datos para pronosticar la demanda diaria con un error medio absoluto de 1,08 unidades. La validación con pruebas funcionales permitió verificar los procesos principales del sistema.')
set_text(paras[30], 'Palabras clave: panadería; pedidos en línea; PostgreSQL; gestión de inventario')

set_text(paras[33], 'Este capítulo presenta la institución, el problema detectado, la justificación, los objetivos y la solución propuesta, con el fin de demostrar que la necesidad es real y que el sistema desarrollado la atiende.')
set_text(paras[36], 'La Preferida es una panadería y repostería artesanal de Santa Cruz que produce panes, masas, tortas y repostería fina. Su organización contempla un administrador, dos empleados y clientes finales; la persona de contacto es el administrador Isaias Edmundo Armella.')
set_text(paras[40], 'Se revisaron soluciones comerciales y de código abierto: una tienda virtual basada en WhatsApp, un sistema de escritorio para panaderías y una plataforma de comercio electrónico. A diferencia de ellas, la propuesta reúne roles, inventario y facturación en una sola aplicación web adaptada a la producción diaria.')
set_text(paras[44], 'El proceso se realizaba de forma dispersa: los pedidos se anotaban en cuaderno o se recibían por mensajería, el stock se verificaba de memoria y la facturación se elaboraba manualmente. El cierre diario podía tomar cerca de dos horas y no existía un historial confiable para analizar la demanda.')
set_text(paras[46], 'La observación permitió identificar cuatro problemas: ausencia de registro centralizado, control de inventario impreciso, falta de permisos por rol y facturación manual. Cada uno provocaba reprocesos, pérdida de ventas, riesgo de accesos indebidos y demoras en la atención.')
set_text(paras[50], 'La panadería carece de un sistema integrado que registre pedidos, controle el inventario y genere información útil para planificar la producción. Esta situación ocasiona pérdidas de datos, quiebres de stock y demoras en la atención al cliente.')
set_text(paras[51], 'Pregunta del problema: ¿Cómo mejorar la gestión de pedidos, inventario y facturación de La Preferida mediante un sistema web que permita reducir pérdidas y demoras?')
set_text(paras[53], 'El sistema justifica su desarrollo por su viabilidad técnica, su impacto económico y su beneficio institucional.')
set_text(paras[55], 'Se emplean tecnologías disponibles y de uso extendido: Node.js, Express, PostgreSQL, Socket.IO y Vite. El equipo cuenta con los equipos de cómputo necesarios y el desarrollador domina dichas herramientas.')
set_text(paras[57], 'La automatización evita reprocesos y reduce el tiempo de cierre en aproximadamente dos horas diarias. Además, el control de inventario disminuye el desperdicio de producto y las ventas perdidas por faltantes.')
set_text(paras[59], 'Los trabajadores disponen de herramientas claras por rol y los clientes pueden realizar y seguir sus pedidos en línea, lo que mejora el servicio y la experiencia de compra.')
set_text(paras[62], 'El objetivo general se formuló considerando los seis componentes solicitados: acción, producto, medio, beneficiario, función y finalidad.')
set_text(paras[64], 'Desarrollar un sistema web de gestión para la panadería La Preferida, con Node.js y PostgreSQL, para la panadería La Preferida de Santa Cruz, que permita registrar pedidos, controlar stock y facturar, con el fin de reducir pérdidas, quiebres de inventario y tiempos de atención.')
set_text(paras[65], 'Objetivo general: Desarrollar un sistema web de gestión para la panadería La Preferida, con Node.js y PostgreSQL, que permita registrar pedidos, controlar el inventario y emitir facturas, con el fin de reducir pérdidas, quiebres de stock y tiempos de atención.')
set_text(paras[67], 'Los objetivos específicos se derivan del objetivo general y se verifican con evidencias concretas al finalizar el proyecto.')
set_text(paras[70], 'Se propone una aplicación web de tres perfiles: administrador, empleado y cliente. Los módulos principales son autenticación con roles, catálogo y carrito, seguimiento de pedidos, punto de venta, inventario, facturación y reportes. El sistema aplica automáticamente un descuento del 10% en la primera compra del cliente.')
set_text(paras[74], 'El sistema cubre registro de usuarios, catálogo, pedidos con retiro o delivery, ventas en mostrador, facturación PDF, reportes Excel y respaldos.')
set_text(paras[76], 'No emite factura electrónica con timbrado oficial, no posee aplicación móvil ni pasarela de pago automática; el código QR es informativo.')
set_text(paras[78], 'Se aplicó Scrum en cinco sprints incrementales. Cada sprint entregó funcionalidad verificable: autenticación, productos, pedidos, ventas y facturación, y finalmente notificaciones en tiempo real.')

tables[1].rows[1].cells[1].text = 'Panadería y Repostería La Preferida'
tables[1].rows[2].cells[1].text = 'Producción y venta de pan, repostería y productos artesanales'
tables[1].rows[3].cells[1].text = 'Mercado Central, 2da Planta — Santa Cruz, Bolivia'
tables[1].rows[4].cells[1].text = '3 (1 administrador y 2 empleados)'
tables[1].rows[5].cells[1].text = 'Alrededor de 30 pedidos semanales en el período analizado'
tables[1].rows[6].cells[1].text = 'Isaias Edmundo Armella — Administrador'
tables[1].rows[7].cells[1].text = 'admin@lapreferida.com'
tables[1].rows[8].cells[1].text = '04/08/2026 – 17/09/2026 (período de prueba)'

similar = [
    ('Tienda virtual por WhatsApp', '2023', 'Catálogo y pedidos por mensajería', 'Nuestro sistema centraliza pedidos, roles e historial'),
    ('Sistema de escritorio para panadería', '2022', 'Ventas e inventario locales', 'Propuesta web, con pedidos en línea y tiempo real'),
    ('Plataforma de comercio electrónico', '2024', 'Venta de productos y pagos en línea', 'Adaptada a producción diaria y pronóstico de demanda')
]
for row, values in zip(tables[2].rows[1:], similar):
    for cell, value in zip(row.cells, values):
        cell.text = value

problems = [
    ('1', 'Pedidos dispersos en papel y WhatsApp', 'Sin registro centralizado', 'Pérdida de información y reprocesos'),
    ('2', 'Inventario revisado de memoria', 'Sin control de stock', 'Quiebres y mermas de productos'),
    ('3', 'Accesos sin distinción de roles', 'Sin control de permisos', 'Riesgo de cambios indebidos'),
    ('4', 'Facturación manual', 'Sin generación automática', 'Errores y demoras en la atención')
]
for row, values in zip(tables[3].rows[1:], problems):
    for cell, value in zip(row.cells, values):
        cell.text = value

components = [
    ('1. Acción', '¿Qué se va a hacer?', 'Desarrollar'),
    ('2. Producto', '¿Qué tipo de sistema?', 'un sistema web de gestión para la panadería'),
    ('3. Medio', '¿Con qué tecnologías?', 'con Node.js y PostgreSQL'),
    ('4. Beneficiario y lugar', '¿Para quién y dónde?', 'para La Preferida de Santa Cruz'),
    ('5. Función', '¿Qué permitirá hacer?', 'registrar pedidos, controlar stock y facturar'),
    ('6. Finalidad', '¿Para qué?', 'reducir pérdidas, quiebres y tiempos de atención')
]
for row, values in zip(tables[4].rows[1:], components):
    for cell, value in zip(row.cells, values):
        cell.text = value

objectives = [
    ('1. Levantar los requerimientos', 'Observación y entrevistas', 'Lista de requerimientos validada'),
    ('2. Diseñar la base de datos e interfaces', 'Modelo ER y diseño de pantallas', 'Esquema PostgreSQL y mockups'),
    ('3. Implementar pedidos, ventas e inventario', 'Node.js, Express, Sequelize y Socket.IO', 'Sistema funcional con API REST'),
    ('4. Entrenar el modelo y validar el sistema', 'Dataset de 3 meses, Random Forest y pruebas funcionales', 'MAE 1,08 y modelo guardado en .joblib')
]
for row, values in zip(tables[5].rows[1:], objectives):
    for cell, value in zip(row.cells, values):
        cell.text = value

modules = [
    ('Inicio de sesión y usuarios', 'Autenticación JWT y permisos por rol', 'Administrador, empleado y cliente'),
    ('Catálogo y pedidos', 'Productos, carrito y seguimiento en tiempo real', 'Cliente y empleado'),
    ('Ventas e inventario', 'Punto de venta, facturas PDF y alertas de stock', 'Empleado y administrador'),
    ('Analítica', 'Pronóstico, reposición, horas pico, clientes por mes y efecto del descuento', 'Administrador'),
]
for row, values in zip(tables[6].rows[1:], modules):
    for cell, value in zip(row.cells, values):
        cell.text = value

schedule = [
    ('1', 'Levantamiento de requerimientos', '04/08/2026', '08/08/2026'),
    ('2', 'Diseño de la base de datos e interfaces', '09/08/2026', '15/08/2026'),
    ('3', 'Desarrollo de pedidos y productos', '16/08/2026', '31/08/2026'),
    ('4', 'Desarrollo de ventas y facturación', '01/09/2026', '15/09/2026'),
    ('5', 'Pruebas y correcciones', '16/09/2026', '30/09/2026'),
    ('6', 'Presentación del proyecto', '01/10/2026', '15/10/2026')
]
for row, values in zip(tables[7].rows[1:], schedule):
    for cell, value in zip(row.cells, values):
        cell.text = value

set_text(paras[81], 'El capítulo describe el gestor, las entidades, los modelos entidad-relación y relacional, y el diccionario de datos del sistema.')
set_text(paras[83], 'Se eligió PostgreSQL por ser un gestor relacional robusto, gratuito y compatible con Sequelize. Permite definir claves foráneas, restricciones y tipos decimales, además de admitir despliegue en la nube mediante Neon.')
set_text(paras[85], 'El sistema cuenta con seis entidades principales que cubren usuarios, catálogo, pedidos, detalle de pedidos y ventas.')
set_text(paras[88], 'El modelo entidad-relación muestra que un rol agrupa a varios usuarios, un usuario realiza varios pedidos y cada pedido genera a lo sumo una venta.')
set_text(paras[92], 'El modelo relacional detalla las claves primarias y foráneas de cada tabla, resolviendo la relación entre pedidos y productos mediante la tabla intermedia detalle_pedidos.')
set_text(paras[96], 'A continuación se presenta el diccionario de datos de la tabla usuarios; el script completo se incluye en el Anexo C.')

entities = [
    ('usuarios', 'Personas que ingresan al sistema y su rol'),
    ('roles', 'Tipos de acceso: administrador, empleado y cliente'),
    ('productos', 'Catálogo con precio, categoría, imagen y stock'),
    ('pedidos', 'Compras registradas con estado, canal y totales'),
    ('detalle_pedidos', 'Productos y cantidades de cada pedido'),
    ('ventas', 'Facturación, ingresos y método de pago')
]
for row, values in zip(tables[8].rows[1:], entities):
    for cell, value in zip(row.cells, values):
        cell.text = value

for table, image in [(tables[9], FIGURAS / 'figura1_er.png'), (tables[10], FIGURAS / 'figura2_relacional.png')]:
    cell = table.rows[0].cells[0]
    cell.text = ''
    paragraph = cell.paragraphs[0]
    paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    paragraph.add_run().add_picture(str(image), width=Cm(13))

dictionary = [
    ('id', 'INTEGER', 'PK', 'Identificador único del usuario'),
    ('nombre', 'VARCHAR', '', 'Nombre del usuario'),
    ('email', 'VARCHAR', 'UK', 'Correo electrónico único'),
    ('rol_id', 'INTEGER', 'FK', 'Referencia a la tabla roles')
]
for row, values in zip(tables[11].rows[1:], dictionary):
    for cell, value in zip(row.cells, values):
        cell.text = value

set_text(paras[99], 'Las fuentes se presentan en formato APA 7.ª edición, en orden alfabético.')
set_text(paras[100], 'Express. (2026). Express: fast, unopinionated, minimalist web framework for Node.js. https://expressjs.com/\nNode.js Foundation. (2026). Node.js documentation. https://nodejs.org/docs/\nPostgreSQL Global Development Group. (2026). PostgreSQL 16 documentation. https://www.postgresql.org/docs/\nPython Software Foundation. (2026). Python 3 documentation. https://docs.python.org/3/\nSequelize. (2026). Sequelize documentation. https://sequelize.org/\nVite. (2026). Vite documentation. https://vite.dev/')
insert_before(paras[101], '7. Ciencia de datos aplicada', heading_style)
insert_before(paras[101], 'El componente de ciencia de datos aprovecha los registros de pedidos, ventas, productos y usuarios de 3 meses en apoyo de las decisiones de la panadería. Se construyó un dataset analítico y se entrenó un modelo de aprendizaje supervisado (Random Forest) para estimar la demanda diaria por producto, con un error medio absoluto de 1,08 unidades. Con esos mismos datos se calcula la reposición sugerida según los días de cobertura del stock, se identifican las horas pico para organizar turnos y se mide el efecto del descuento del 10% en la primera compra sobre la recompra. Los resultados se muestran en el menú Analítica del panel de administración. Los entregables son el dataset en analisis/datos_3_meses, el notebook analisis/analisis_panaderia.ipynb y el modelo entrenado analisis/modelo_demanda.joblib.')
set_text(paras[102], 'Los anexos se organizan por letra y se presentan en páginas independientes.')
set_text(paras[103], 'Tabla 10. Lista de anexos')

annexes = [
    ('Anexo A', 'Carta o nota de aceptación de la institución (documento pendiente de firma)'),
    ('Anexo B', 'Guía y respuestas de la entrevista de requerimientos'),
    ('Anexo C', 'Script SQL de creación de la base de datos (la_preferida_dump.sql)'),
    ('Anexo D', 'Capturas de las pantallas principales del sistema'),
    ('Anexo E', 'Evidencia de la presentación a la institución (pendiente)'),
    ('Anexo F', 'Notebook del modelo, dataset y modelo entrenado'),
]
for row, values in zip(tables[12].rows[1:], annexes):
    for cell, value in zip(row.cells, values):
        cell.text = value

doc.add_paragraph('Anexo A. Carta de aceptación de la institución', heading_style)
doc.add_paragraph('Documento pendiente de firma por la institución. Una vez firmado, se adjuntará en esta sección.')

doc.add_paragraph('Anexo B. Guía y respuestas de la entrevista de requerimientos', heading_style)
questions = [
    ('1. ¿Cómo se registran actualmente los pedidos?', 'En cuaderno, WhatsApp y de memoria, sin un historial centralizado.'),
    ('2. ¿Cómo se controla el inventario?', 'Se revisa visualmente y no se registran salidas por cada venta.'),
    ('3. ¿Quiénes intervienen en el proceso?', 'Un administrador, dos empleados y los clientes finales.'),
    ('4. ¿Qué problema genera mayor pérdida de tiempo?', 'La facturación manual y el cierre diario, de hasta dos horas.'),
    ('5. ¿Qué información se necesita para planificar?', 'Ventas por producto, día de semana, hora y stock disponible.')
]
for question, answer in questions:
    p = doc.add_paragraph()
    p.add_run(question + ' ').bold = True
    p.add_run(answer)

doc.add_paragraph('Anexo C. Script SQL de la base de datos', heading_style)
doc.add_paragraph('El script completo de creación y carga de datos se encuentra en backend/db_preferida/la_preferida_dump.sql y en la carpeta de exportación del proyecto.')

doc.add_paragraph('Anexo D. Capturas de pantallas', heading_style)
captions = [
    ('landing_page_1787588027268.png', 'Figura 3. Página principal del catálogo público'),
    ('login_page_1787588047774.png', 'Figura 4. Inicio de sesión'),
    ('admin_dashboard_1787588206712.png', 'Figura 5. Panel de control del administrador'),
    ('admin_products_1787588298447.png', 'Figura 6. Gestión de productos'),
    ('admin_pedidos_1787588808607.png', 'Figura 7. Gestión de pedidos'),
    ('admin_charts_1787616394752.png', 'Figura 8. Gráficos del dashboard'),
    ('employee_pos_1787617002315.png', 'Figura 9. Punto de venta del empleado')
]
for filename, caption in captions:
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.add_run().add_picture(str(CAPTURAS / filename), width=Cm(12))
    cap = doc.add_paragraph(caption)
    cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    src = doc.add_paragraph('Fuente: elaboración propia.')
    src.alignment = WD_ALIGN_PARAGRAPH.CENTER

doc.add_paragraph('Anexo E. Evidencia de la presentación', heading_style)
doc.add_paragraph('Pendiente de registrar: fotografías o acta de la presentación a la institución.')

doc.add_paragraph('Anexo F. Notebook y modelo de ciencia de datos', heading_style)
doc.add_paragraph('El dataset se encuentra en analisis/datos_3_meses, el notebook en analisis/analisis_panaderia.ipynb y el modelo entrenado en analisis/modelo_demanda.joblib.')

doc.core_properties.title = 'Proyecto Final de Taller II — La Preferida'
doc.core_properties.author = 'Isaias Edmundo Armella'

for paragraph in doc.paragraphs:
    for run in paragraph.runs:
        run.font.name = 'Times New Roman'
        run.font.color.rgb = RGBColor(0, 0, 0)
        if 'Heading 1' in paragraph.style.name:
            run.font.size = Pt(14)
            run.font.bold = True
        else:
            run.font.size = Pt(12)

for table in doc.tables:
    for row in table.rows:
        for cell in row.cells:
            for paragraph in cell.paragraphs:
                for run in paragraph.runs:
                    run.font.name = 'Times New Roman'
                    run.font.size = Pt(10)
                    run.font.color.rgb = RGBColor(0, 0, 0)

footer = doc.sections[0].footer.paragraphs[0]
footer.alignment = WD_ALIGN_PARAGRAPH.RIGHT
run = footer.add_run()
begin = OxmlElement('w:fldChar')
begin.set(qn('w:fldCharType'), 'begin')
instruction = OxmlElement('w:instrText')
instruction.set(qn('xml:space'), 'preserve')
instruction.text = ' PAGE '
end = OxmlElement('w:fldChar')
end.set(qn('w:fldCharType'), 'end')
run._r.append(begin)
run._r.append(instruction)
run._r.append(end)
run.font.name = 'Times New Roman'
run.font.size = Pt(12)

doc.save(OUTPUT)
print('WORD', OUTPUT)
