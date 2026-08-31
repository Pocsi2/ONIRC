# Onirc — Sistema de movimiento

Fecha de revisión: 30 de agosto de 2026
Alcance: Release Candidate «Archivo de luz»

## Regla de diseño

Onirc no anima para adornar. Cada transición debe comunicar al menos una función:

| Principio | Aplicación |
| --- | --- |
| Continuidad | Mes, foco y composer viven en la URL del calendario; volver devuelve el foco a la Perla origen. |
| Profundidad | La atmósfera queda detrás, el calendario conserva contexto y Ópalo aparece sólo al enfocar o escribir. |
| Foco | Seleccionar una Perla recede el paisaje sin borrarlo. |
| Transformación | La Perla comparte `layoutId` con la memoria enfocada y se convierte en su origen visual. |
| Feedback | Guardar, publicar, retirar, borrar y deshacer tienen confirmación breve y legible. |

El tono es orgánico, quieto y físico: sin rebotes fuertes, zooms rápidos, partículas ni deriva constante en reposo.

## Tokens semánticos

| Token | Valor | Uso |
| --- | ---: | --- |
| `motion-instant` / `--motion-instant` | 100 ms | Cambio esencial y fallback reducido |
| `motion-fast` / `--motion-fast` | 180 ms | Presión, hover y foco material |
| `motion-standard` / `--motion-standard` | 320 ms | Navegación, receso de contexto y feedback |
| `motion-expressive` / `--motion-expressive` | 560 ms | Revelaciones breves y composer |
| `motion-dream` / `--motion-dream` | 820 ms | Perla → Memoria y retorno |
| `ambientSlow` / `--motion-ambient-slow` | 24–36 s | Atmósfera; nunca contenido esencial |

Los valores ejecutables viven en `src/lib/motion/tokens.ts` y las variables CSS en `src/app/globals.css`. Los easings, springs y transiciones no se repiten en los componentes.

## API de intención

`motionVariants` expone `pageEnter`, `pageExit`, `softReveal`, `dreamReveal`, `pearlHover`, `pearlSelected`, `memoryReturn` y `ambientFloat`. Las exportaciones anteriores se conservan como compatibilidad, pero las nuevas superficies deben consumir nombres de intención, no duraciones arbitrarias.

## Capas espaciales

| Capa | Rol | Movimiento |
| --- | --- | --- |
| Z0 | Lienzo base | Inmóvil |
| Z1 | Atmósfera | Gradientes lentos, muy bajo contraste |
| Z2 | Ambiente | Luz y formas puntuales, sin partículas |
| Z3 | Calendario | Estable; sólo cambia el foco |
| Z4 | Superficies | Opacidad, transform y respuesta material breve |
| Z5 | Sueño enfocado | Ópalo, `layoutId`, entrada lenta |
| Z6 | Navegación | Visible y estable |
| Z7 | Feedback | Toast o estado contextual, nunca modal para la memoria |

## Firma Perla → Memoria → Perla

1. Toque, teclado o clic enfoca la Perla.
2. El paisaje reduce prioridad, conserva mes y fecha.
3. La Perla y la memoria comparten `layoutId` cuando la arquitectura lo permite.
4. Aparecen título, fecha y narrativa en ese orden.
5. Al volver, se elimina `dream` y el foco retorna al origen.

El detalle no es un modal convencional ni una ruta dinámica: vive en `/calendar?month=…&dream=…`, por lo que funciona en la exportación estática.

## Estela eléctrica

La estela es una señal de recorrido, no un fondo permanente. Usa SVG, `transform` y opacidad. Se activa al cargar y durante una ventana corta después de scroll, pointer o resize; al asentarse la energía se detiene. No hay `requestAnimationFrame` continuo cuando la pantalla está quieta.

## Reduced motion

Con `prefers-reduced-motion: reduce` se inmovilizan atmósfera, estela, paralaje y grandes transformaciones. Se conservan foco visible, jerarquía, estados `aria-pressed`, anuncios, navegación y la información completa.

## Presupuesto

- Sin partículas, video, WebGL, canvas ni actualizaciones continuas de React para animar.
- Preferir `transform` y `opacity`; no animar layout, blur, filtros ni sombras grandes de forma continua.
- `backdrop-filter` sólo en superficies pequeñas y necesarias.
- Validar idle, scroll y pointer en desktop; en móvil se omiten parallax y complejidad ambiental.
