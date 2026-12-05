# NovaMarket - Tracking de filtros

Grupo 2602
Fecha: 04/12/2026

## Evento existente

filter_applied

## Nuevos filtros incorporados

| filter_type | filter_value | Parámetros adicionales |
| --- | --- | --- |
| categoria | Computación | Ninguno |
| marca | genius | Ninguno |
| color | negro | Ninguno |
| precio | 10000 - 50000 | price_min, price_max, currency |

La moneda utilizada es ARS.

## Pruebas realizadas

- Selección de marca: correcta.
- Selección de color: correcta.
- Rango completo de precios: correcto.
- Precio máximo individual: correcto.
- Rango inválido: validado manualmente.
- Limpieza de filtros: comprobación manual.
- ESLint y build: correctos.

## Consideraciones

- El precio se registra al finalizar la edición.
- No se registra un evento por cada tecla.
- No se registran rangos inválidos ni vacíos.
- No se incluyen datos personales.
- Los eventos se registran localmente en desarrollo.
- No existe conexión con plataformas externas de Analytics.

## Pendientes

- Validación de los nuevos parámetros por Data Analytics.
- Definición del seguimiento de ordenamiento y búsqueda.
- Integración con la plataforma de Analytics acordada.
- Pruebas de tracking con el Backend.
- Coordinación de identificadores con el catálogo V3.
