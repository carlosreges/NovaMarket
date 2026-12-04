# NovaMarket - Informe de pruebas de integración

## Datos generales

- Fecha: 04/12/2026
- Equipo: 2602
- Área: Frontend
- Responsable: Cristina Carrizo
- Rama: feature/ajustes-equipo-2602
- Commit evaluado: adbb415
- Entorno: local / QA
- Frontend: http://localhost:5173
- Backend: http://localhost:3000

## Objetivo

Validar los nuevos ajustes del Frontend con la API
y comprobar que no afecten el flujo de compra existente.

## Resultados

| Prueba | Resultado |
|---|---|
| Carga del catálogo desde API | Aprobado |
| Buscador global | Aprobado |
| Filtro por categoría | Aprobado |
| Filtro por marca | Aprobado |
| Filtro por color | Aprobado |
| Rango de precios | Aprobado |
| Ordenamiento por precio | Aprobado |
| Limpieza de filtros | Aprobado |
| Persistencia de filtros en URL | Aprobado |
| Inicio de sesión | Aprobado con observación |
| Carga del carrito autenticado | Aprobado |
| Agregar producto al carrito | Aprobado |
| Modificar cantidad | Aprobado |
| Cálculo de subtotal y total | Aprobado |
| Acceso al checkout autenticado | Aprobado |
| Eliminar producto | Aprobado |
| Carrito vacío | Aprobado |
| Cierre de sesión | Aprobado |
| Adaptación móvil | Aprobado |

## Observación de autenticación

Durante el primer intento de inicio de sesión,
el Frontend mostró un error de conexión.

Diagnóstico realizado:

- Backend accesible.
- Preflight CORS: HTTP 204.
- Credenciales ficticias: HTTP 401.
- Inicio de sesión posterior: HTTP 200.
- Productos, categorías y carrito: HTTP 200.

La causa inicial no pudo determinarse.
Se recomienda monitorear si vuelve a ocurrir.

## Alcance y limitaciones

- Pruebas manuales realizadas en entorno local.
- Vista móvil mediante herramientas de Chrome.
- Se utilizó el catálogo anterior de QA.
- No se confirmó ningún pedido.
- No se modificó el stock ni el esquema de datos.
- No se actualizó la demo publicada en Vercel.
- Este informe no reemplaza la matriz oficial de QA.

## Pendientes

- Confirmación y activación del catálogo V3.
- Identidad visual definitiva.
- Actualización de imágenes y banners.
- Microcopy acordado con Marketing.
- Validación de eventos de analítica.
- Pruebas finales de regresión.
- Despliegue posterior a la validación del equipo.

## Prueba adicional posterior a los ajustes semánticos

- Pedido de prueba: #19.
- Producto: Gabinete ViewSonic (C_02).
- Cantidad: 1 unidad.
- Total: $84.745 ARS.
- Registro del pedido: correcto.
- Cancelación desde Administración: correcta.
- Stock posterior a la cancelación: 20 unidades.
- Estado final del pedido: cancelado.
- Sin cobros reales.

El pedido permanece registrado en el historial de QA.
La prueba se realizó después de la ronda inicial
de integración documentada anteriormente.
