# GestionadorDeTurnos_Frontend

Frontend sencillo para el proyecto `GestionadorDeTurnos`.

Requisitos
- Backend corriendo en `http://localhost:5000` (por defecto). Ajusta `window.__API_BASE__` antes de cargar el script si tu backend está en otra URL.

Estructura
- `index.html` — Entrada principal (SPA)
- `src/api.js` — Funciones que consumen la API del backend
- `src/app.js` — Lógica de ruteo y vistas
- `src/styles.css` — Estilos

Cómo usar
1. Asegúrate de tener el backend ejecutando (por ejemplo `python run.py` en la carpeta `GestionadorDeTurnos`).
2. Abre `index.html` en un navegador (puedes usar un servidor estático simple, p.ej. con `python -m http.server 8000` desde esta carpeta, o abrir el archivo directamente).

Notas y supuestos
- Durante el análisis detecté estos endpoints expuestos en el backend:
	- GET `/pacientes/` — listar pacientes
	- GET `/pacientes/<id>/` — obtener paciente
	- PUT `/pacientes/<id>/` — actualizar paciente
	- DELETE `/pacientes/<id>/` — borrar paciente
	- GET `/agendas` — listar agendas
	- POST `/agendas` — crear agenda
	- DELETE `/agendas/<id>` — borrar agenda

- No encontré endpoints REST para turnos ni recepcionistas en `app/resources`. El frontend muestra placeholders para estas secciones; si quieres, puedo añadir endpoints en el backend o ampliar el frontend para consumirlos cuando estén disponibles.

Extensiones recomendadas
- Agregar formularios de creación de pacientes (POST) en el backend y descomentar la UI correspondiente.
- Mejorar UX: paginación, confirmaciones, validaciones más robustas.

---

## Unir el frontend con el backend

Pasos rápidos para conectar la interfaz con tu API:

1. Asegurate de que el backend (por ejemplo una app Flask) esté corriendo y que exponga los endpoints bajo `/api/v1` o ajusta la URL que usa el frontend.

2. Habilitá CORS en el backend para permitir llamadas desde `http://localhost:8000` (o desde el origen donde sirvas el frontend). En Flask se usa `flask-cors`:

```py
from flask_cors import CORS
app = Flask(__name__)
CORS(app)
```

3. Formas de indicarle al frontend la URL del backend:

 - Usar query param `api` al abrir la app. Ejemplo:

```
http://localhost:8000/?api=http://localhost:5000
```

 - Desde la consola del navegador, ejecutar la función global expuesta `setApiBase(url)`, p. ej.:

```
setApiBase('http://localhost:5000')
```

La URL seleccionada se guarda en `localStorage` bajo la clave `gt_api_base`.

4. Ejemplo rápido para levantar un backend Flask (Windows PowerShell):

```powershell
python -m venv .venv; .\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
set FLASK_APP=app.py
flask run --port 5000
```

5. Probar la integración

- Levantá el frontend (por ejemplo `py -3 -m http.server 8000`) y abrí la URL con `?api=` apuntando a tu backend.
- Verificá en DevTools → Network que las llamadas a `/api/v1/...` retornan 200. Si fallan, revisá CORS o la URL base.

Si pegás el backend en el workspace puedo:
- Revisarlo y ajustar los endpoints para que encajen con `src/api.js`.
- Añadir una pequeña página de configuración en el frontend para cambiar la URL del API desde la UI.