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

Si querés, continúo con:
- Implementar páginas avanzadas de Turnos y Recepcionistas (requiere endpoints en backend).
- Añadir build con `vite` o `webpack` y uso de un framework (React/Vue) si preferís.
# GestionadorDeTurnos_Frontend