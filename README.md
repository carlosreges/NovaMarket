# NovaMarket | E-commerce tecnológico

![React](https://img.shields.io/badge/React-Frontend-61DAFB?logo=react)
![Vite](https://img.shields.io/badge/Vite-Build-646CFF?logo=vite)
![Node.js](https://img.shields.io/badge/Node.js-Backend-339933?logo=node.js)
![Express](https://img.shields.io/badge/Express-API-000000?logo=express)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-4169E1?logo=postgresql)
![License](https://img.shields.io/badge/License-MIT-green)

## Sobre el proyecto

NovaMarket es una plataforma de comercio electrónico orientada
a la venta de productos tecnológicos.

Proyecto de simulación laboral de ocho semanas impulsado por
**Talently Lab — Equipo 2602**.

Su objetivo es desarrollar una experiencia de compra digital
funcional, responsive y segura, integrando Frontend, Backend,
base de datos, diseño UX/UI, análisis de datos y marketing.

## Estado del proyecto

| Entorno | Estado |
|---|---|
| Frontend DEMO | Validado localmente |
| Aplicación Full Stack | Validada localmente |
| Base de datos PostgreSQL | Conectada en QA |
| Despliegue Frontend DEMO | Publicado en Vercel |
| Despliegue Backend | Pendiente |

Rama de integración: `integration/novamarket-qa`.

## Funcionalidades implementadas

### Experiencia de compra

- Página de inicio con carrusel responsive.
- Catálogo de productos tecnológicos.
- Búsqueda y filtros por categoría.
- Detalle individual de productos.
- Carrito de compras.
- Control de cantidades y disponibilidad.
- Checkout de invitados en QA local.
- Checkout de usuarios autenticados.
- Confirmación de pedidos.
- Pagos simulados.

### Gestión de usuarios

- Registro de clientes.
- Inicio y cierre de sesión.
- Autenticación mediante JWT.
- Persistencia de sesión.
- Rutas protegidas por roles.
- Historial y detalle de pedidos propios.

### Panel de administración

- Dashboard administrativo.
- Gestión de productos.
- Control de precios y stock.
- Activación y desactivación de productos.
- Gestión y consulta de pedidos.
- Filtros por estado.
- Confirmación y cancelación de pedidos.
- Restitución de stock al cancelar pedidos pendientes.

### Diseño y experiencia de usuario

- Diseño adaptable a celulares, tablets y computadoras.
- Identidad visual de NovaMarket.
- Imágenes de productos ilustrativas cuando no hay imágenes oficiales.
- Optimización de banners y recursos mediante WebP.
- Controles de pausa y navegación del carrusel.
- Adaptación de tablas de pedidos a tarjetas en dispositivos móviles.

## Tecnologías utilizadas

| Área | Tecnologías |
|---|---|
| Frontend | React, Vite, JavaScript, CSS |
| Navegación | React Router |
| Estado global | Context API |
| Backend | Node.js, Express |
| API | REST |
| Base de datos | PostgreSQL |
| Base de datos QA | Neon |
| Autenticación | JWT, bcryptjs |
| Seguridad | Helmet, CORS, express-validator, express-rate-limit |
| Control de versiones | Git, GitHub |
| Despliegue previsto | Vercel, Render |

## Arquitectura

```text
Usuario
   |
   v
Frontend (React + Vite)
   |
   | API REST / JSON / JWT
   v
Backend (Node.js + Express)
   |
   v
PostgreSQL (Neon o entorno local)
```

## Estructura del repositorio

```text
NovaMarket/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   └── scripts/
│   ├── server.js
│   └── package.json
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── services/
│   │   └── utils/
│   ├── vercel.json
│   └── package.json
└── README.md
```

## Instalación

Requisitos:

- Node.js compatible con Vite.
- npm.
- Git.
- PostgreSQL para el modo Full Stack.

Desde Git Bash:

```bash
git clone https://github.com/carlosreges/NovaMarket.git
cd NovaMarket
git switch integration/novamarket-qa
```

## Modo DEMO

Permite explorar el catálogo y realizar compras simuladas
sin conectar el Backend ni la base de datos.

Desde la raíz del repositorio, en Git Bash:

```bash
cd frontend
npm install
VITE_USAR_API=false npm run dev
```

Abrir la URL indicada por Vite.

La autenticación y las funciones administrativas no están
habilitadas en este modo.

Para generar el build de la DEMO:

```bash
VITE_USAR_API=false npm run build
```

## Modo Full Stack

### Terminal 1: Backend

Desde la raíz del repositorio:

```bash
cd backend
npm install
cp -n .env.example .env
```

Completar las variables de entorno con la configuración
correspondiente a una base de datos de desarrollo o QA.

| Variable | Descripción |
|---|---|
| PORT | Puerto del servidor, por defecto 3000 |
| NODE_ENV | Entorno de ejecución |
| DATABASE_URL | Conexión PostgreSQL en la nube |
| JWT_SECRET | Clave privada de autenticación |
| JWT_EXPIRES_IN | Duración de los tokens |
| FRONTEND_URL | Origen autorizado del Frontend |
| SEED_QA | Habilitación de operaciones de QA |
| QA_ADMIN_PASSWORD | Contraseña del administrador de prueba |
| QA_CLIENT_PASSWORD | Contraseña del cliente de prueba |
| TRUST_PROXY_HOPS | Cantidad de proxies confiables; 0 por defecto |

También se admite PostgreSQL local mediante DB_HOST,
DB_PORT, DB_USER, DB_PASSWORD y DB_NAME.

Para una base nueva, revisar el esquema ubicado en
`backend/src/config/schema.sql`.

La inicialización y el seed deben realizarse únicamente
sobre una base autorizada de desarrollo o QA, siguiendo
las instrucciones del Backend.

Iniciar el servidor:

```bash
npm run dev
```

API local: http://localhost:3000

Health check: http://localhost:3000/api/health

### Terminal 2: Frontend

Desde la raíz del repositorio:

```bash
cd frontend
npm install
```

Crear el archivo `frontend/.env.local` con:

```env
VITE_USAR_API=true
VITE_API_URL=http://localhost:3000
```

Iniciar el Frontend:

```bash
npm run dev
```

Aplicación local: http://localhost:5173

## Seguridad

El proyecto incorpora:

- Hash de contraseñas mediante bcrypt.
- Autenticación JWT.
- Autorización según roles.
- Consultas SQL parametrizadas.
- Protección de endpoints administrativos.
- Validación de datos de entrada.
- Restricciones de acceso a pedidos ajenos.
- Cabeceras de seguridad mediante Helmet.
- Configuración de CORS.
- Conexión cifrada a PostgreSQL en la nube.
- Transacciones para gestionar pedidos y stock.
- Idempotencia en el checkout de invitados.
- Validación de configuración al iniciar en producción.
- Límites de solicitudes de autenticación.

| Operación | Límite por IP |
|---|---|
| Inicio de sesión | 10 solicitudes cada 15 minutos |
| Registro | 5 solicitudes por hora |

El checkout de invitados permanece restringido a QA local.

Las credenciales, archivos .env y claves privadas
no deben incorporarse al repositorio.

## Pruebas y control de calidad

Resultados registrados durante la integración local
del 3 de diciembre de 2026:

| Verificación | Resultado |
|---|---|
| Endpoints sin autenticación | 6/6 aprobadas |
| Permisos del cliente | 7/7 aprobadas |
| Privacidad entre clientes | 5/5 aprobadas |
| Estabilidad básica de la API | 10/10 aprobadas |
| Límites de autenticación | 18/18 aprobadas |
| Total de estas series | 46/46 aprobadas |
| Auditoría npm Frontend | 0 vulnerabilidades reportadas |
| Auditoría npm Backend | 0 vulnerabilidades reportadas |
| ESLint | Sin errores |
| Build Frontend Full Stack | Exitoso |
| Build Frontend DEMO | Exitoso |
| Integración Git | Sin conflictos |

Estas comprobaciones corresponden al entorno local
y no constituyen una auditoría integral de seguridad,
accesibilidad o rendimiento.

## Analítica y KPIs

Eventos instrumentados para pruebas locales:

- view_item_list
- view_item
- filter_applied
- add_to_cart
- remove_from_cart
- begin_checkout

La integración con un proveedor de analítica externo
todavía está pendiente.

### KPIs propuestos

| KPI | Fórmula | Fuente prevista |
|---|---|---|
| Ticket promedio | Total de ventas / cantidad de compras | Pedidos |
| Abandono de carrito | Carritos abandonados / total de carritos × 100 | Carts |

Las definiciones y filtros de los KPIs deberán
coordinarse con el equipo de análisis de datos.

## Documentación adicional

- [Documentación Backend](backend/README.md)
- [Documentación Frontend](frontend/README.md)
- [Componentes](frontend/src/components/README.md)
- [Contextos](frontend/src/context/README.md)
- [Rutas](frontend/src/routes/README.md)

## Despliegue

### DEMO pública

- Plataforma prevista: Vercel.
- Framework: Vite.
- Directorio: frontend.
- Variable: VITE_USAR_API=false.
- Directorio de salida: dist.

**Demo disponible:** [Abrir NovaMarket](https://novamarket-2602-demo.vercel.app)

Publicada el 3 de diciembre de 2026.

### Entorno Full Stack

- Frontend: Vercel.
- Backend: Render.
- Base de datos: PostgreSQL en Neon.

El despliegue remoto requiere validar el proxy,
las credenciales, CORS y las protecciones contra abusos.

No se procesan pagos reales.

## Próximos pasos

- Publicación de la DEMO completada.
- Despliegue seguro del entorno Full Stack.
- Validación del proxy remoto.
- Preparación segura del checkout de invitados remoto.
- Integración con Google Analytics.
- Definición del semáforo de stock.
- Pruebas del entorno publicado.
- Documentación final y entrega al equipo.

## Equipo

**Talently Lab — Equipo 2602**

Proyecto colaborativo con participación de las áreas de:

- Project Management.
- Frontend.
- Backend.
- UX/UI.
- Análisis de datos.
- Marketing.

## Convenciones de trabajo

- Commits al finalizar cada tarea.
- Ramas independientes por funcionalidad.
- Documentar las decisiones técnicas.
- Priorizar la funcionalidad del MVP.
- Revisar los errores completos antes de aplicar cambios.
- Trabajar en bloques de tiempo definidos.
- Coordinar las integraciones con el equipo.
- Proteger la rama principal.

## Licencia

MIT — Proyecto educativo y entorno de simulación laboral.

---

**NovaMarket — Tecnología, innovación y experiencia digital.**
