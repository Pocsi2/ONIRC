# Onirc — Auditoría de movimiento

Fecha: 30 de agosto de 2026
Estado: cierre local de Release Candidate «Archivo de luz»

## 1. Movimiento existente y 2. Transiciones

| Área | Implementación actual | Principio | Evaluación |
| --- | --- | --- | --- |
| Portada | Tres actos, reveals al entrar en viewport, barra de progreso y estela eléctrica | Profundidad, continuidad | Conservar; primera pantalla ya no depende de seis escenas |
| Atmósfera | Dos gradientes transform-only de baja opacidad | Profundidad | Conservar con reduced motion inmóvil |
| Calendario | Cambio de mes por URL, receso al enfocar, Perlas con hover/foco/selección | Continuidad, foco | Conservar; no se animan fechas vacías |
| Perla → Memoria | `AnimatePresence`, `layoutId`, `memoryReturn` y fondo recedido | Continuidad, transformación | Interacción firma |
| Composer | Lámina Ópalo, reveal progresivo, guardado recuperable | Profundidad, feedback | Conservar; cuerpo primero |
| Borrado/deshacer | Toast con entrada corta y retorno del estado | Feedback | Conservar |

El detalle continúa en `/calendar?month=…&dream=…`; no hay transición genérica de página que borre el origen.

## 3. Capas visuales

La jerarquía efectiva es Z0 lienzo, Z1 atmósfera, Z2 ambiente, Z3 calendario, Z4 superficies, Z5 sueño enfocado, Z6 navegación y Z7 feedback. Los tokens están centralizados en `globals.css`; no se agregaron z-indexes arbitrarios en esta fase.

## 4. Estados de interacción

- Perla: `default`, `hover`, `focus`, `selected` y `multiple` mediante `data-pearl-state` y variantes semánticas.
- Botones y links: foco visible, objetivos mínimos de 44 px y respuesta de material breve.
- Composer: borrador, guardando, error, descarte confirmado y éxito silencioso.
- Archivo: estado congelado explícito, retorno al calendario y sin lectura directa de Firestore.
- Móvil: las acciones son táctiles; ninguna función depende sólo de hover.

## 5. Fortalezas

- El calendario se mantiene como paisaje temporal, no matriz de tarjetas.
- La memoria enfocada conserva contexto y devuelve el foco al origen.
- El primer viewport ofrece las dos rutas principales.
- La estela expresa recorrido y se detiene cuando no hay interacción.
- Reduced motion conserva información y usabilidad.

## 6. Inconsistencias resueltas

- Portada demasiado larga y fragmentada: reducida a tres actos.
- Valores duplicados: `motion-standard` alineado a 320 ms en JS y CSS.
- API de movimiento poco explícita: añadidos variants semánticos sin romper exports existentes.
- Estado de Perla no expuesto a tecnología asistiva: añadido `aria-pressed` y foco visible.
- Composer cerraba tras un fallo de publicación: conserva contenido e ID para reintento.
- Archivo congelado sin salida clara: añadido retorno seguro al calendario.
- El lector cliente aceptaba campos desconocidos: allow-list exacta para proyecciones.

## 7. Riesgos técnicos

- `backdrop-filter` y blur siguen siendo más caros en algunos móviles, aunque están acotados.
- El E2E estático no sustituye sesión real con Firebase ni Worker autenticado.
- La estela se actualiza por input y tiene una ventana de asentamiento; debe revisarse en perfiles de bajo consumo.
- El emulador de Firestore requiere Java y puede no estar disponible en todos los entornos locales.

## 8. Riesgos UX

- La publicación sigue congelada por privacidad; el enlace público es destino honesto, no una promesa de disponibilidad.
- El receso del calendario debe validarse visualmente en pantallas muy pequeñas para asegurar que la memoria siga siendo legible.
- Los estados de error del Worker autenticado aún requieren un recorrido de producción.

## 9. Efectos redundantes retirados o evitados

- Se retiró la secuencia de seis escenas de la portada.
- No se añadieron partículas, loops decorativos, WebGL ni animación por cada día.
- La estela dejó de renderizar frames de manera indefinida en idle.
- No se animan filtros, dimensiones de layout ni superficies grandes continuamente.

## 10. Recomendaciones

1. Ejecutar QA visual humana en 320, 390, 768, 1366, 1440 y 1920 px.
2. Validar Google/correo, publicación, retiro y reporte con dos cuentas reales sin exponer IDs.
3. Mantener el archivo congelado hasta completar retiro heredado y evidencia de reglas/Worker.
4. Medir Lighthouse publicado y registrar consola limpia antes de promover Release Candidate.
5. Hacer una prueba cualitativa de comprensión con lector de pantalla y cinco personas.
