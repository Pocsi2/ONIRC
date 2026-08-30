# Onirc — Continuidad Editorial

**Fecha:** 2026-08-30  
**Estado:** aprobado por el propietario para planificación técnica  
**Dirección seleccionada:** B · Continuidad Editorial  
**Producto:** Onirc, archivo personal y seudónimo de sueños

## 1. Tesis de experiencia

Onirc debe sentirse como un lugar al que se entra para conservar y recorrer memorias, no como un panel que se opera. La identidad se construye con tres elementos coordinados:

- una landing editorial breve que explica el producto desde el primer pliegue;
- un paisaje temporal circular donde las Perlas representan momentos con memoria;
- una transición continua Perla → Memoria → Perla que preserve el origen espacial.

La dirección B conserva el carácter cinematográfico de la versión actual, pero lo comprime a tres actos. El objetivo es aumentar la claridad, no aumentar la cantidad de efectos.

## 2. Límites de producto

Incluido en esta vuelta:

- rediseño de la landing en tres actos;
- calendario privado como experiencia principal;
- detalle integrado al estado del calendario, sin modal convencional;
- composer progresivo para crear y editar memorias;
- línea eléctrica como firma de continuidad;
- estados vacíos, de error, carga, foco y recuperación explícitos;
- tema y materiales existentes, refinados con roles semánticos;
- QA responsive, accesible, reducido y de rendimiento.

No incluido:

- IA, analytics, perfiles, seguidores, ranking o engagement social;
- nuevo backend o migración de proveedor;
- activar el archivo público antes de pasar los gates de privacidad;
- reescribir DreamStore, Firebase o Cloudflare sin una necesidad demostrada;
- nuevas dependencias de ejecución salvo una evidencia técnica clara.

## 3. Arquitectura de información

### Acto I — Registrar

La primera pantalla debe responder en pocos segundos qué es Onirc y qué puede hacer el visitante. Contendrá:

- wordmark Onirc;
- promesa breve: `Tus sueños para siempre.`;
- una explicación de una sola línea, sin copy romántico excesivo;
- aviso honesto sobre cuenta y sincronización, cuando corresponda;
- acción primaria hacia el calendario privado;
- acción secundaria hacia el archivo público o su estado congelado.

Las dos rutas estarán visibles por encima del primer pliegue. Ningún destino esencial dependerá de recorrer varios miles de píxeles.

### Acto II — Escribir

La segunda escena presenta el registro como escritura de memoria:

1. narrativa primero;
2. fecha válida, sin fechas futuras;
3. título opcional o sugerido después de releer;
4. visibilidad privada por defecto;
5. enlace opcional EEG/fMRI;
6. publicación sólo después de una decisión deliberada.

El texto de las acciones debe ser humano y directo: `Guardar memoria`, `Volver a leer`, `Hacer público` y `Cancelar`. No usar `Submit`, `Create Record` ni lenguaje administrativo.

### Acto III — Recorrer

La tercera escena introduce el calendario como paisaje temporal:

- un mes y año claramente legibles;
- navegación anterior/siguiente/hoy sin apariencia de calendario corporativo;
- fechas silenciosas si no tienen memoria;
- Perlas discretas si tienen una o más memorias;
- colección finita para múltiples sueños en la misma fecha;
- foco visual sobre la Perla seleccionada;
- acceso al detalle mediante continuidad espacial.

## 4. Continuidad de navegación

El calendario seguirá siendo la fuente de contexto para el foco de memoria. La URL conservará:

```text
/calendar?month=YYYY-MM&dream={id}&compose={new|id}
```

Reglas:

- seleccionar una Perla actualiza `dream` y conserva `month`;
- abrir una colección no pierde la fecha ni el mes;
- cerrar o volver elimina `dream` y devuelve el foco a la Perla origen;
- crear una memoria vuelve al mismo mes y revela la nueva Perla;
- editar mantiene el mes y la relación con el sueño;
- Atrás/Adelante del navegador deben conservar el recorrido;
- el detalle no debe depender de una ruta dinámica de servidor para funcionar en GitHub Pages.

## 5. Sistema visual

### Materiales

Los materiales existentes se conservarán con usos exclusivos:

| Material | Uso | Regla |
| --- | --- | --- |
| Pearl | Perlas, calendario, memoria enfocada | luz y presencia, no botón brillante |
| Frost | navegación, controles, composer | soporte táctil y legibilidad |
| Opal | transición activa, foco y feedback | breve, no superficie permanente |
| Mist | contexto secundario, estados inactivos | baja prioridad, nunca ilegible |
| Light | línea de memoria y señal de orientación | rojo eléctrico sólo como señal |

La base permanece clara. Una escena no debe sumar simultáneamente múltiples gradientes fuertes, halos, blur y superficies translúcidas.

### Tipografía

- jerarquía editorial visible entre título, fecha, narrativa y acciones;
- peso fino donde el contraste lo permita, nunca a costa de legibilidad;
- tracking amplio en etiquetas pequeñas;
- títulos grandes sólo cuando guíen el ritmo de la escena;
- narrativa con ancho cómodo y respiración vertical;
- contraste y focus ring verificables con axe.

### Línea eléctrica

La línea no es un adorno permanente ni un puntero que persigue al usuario.

- en la landing une los tres actos;
- durante scroll responde de forma acotada al avance de la escena;
- al elegir una Perla nace en su posición y conecta con la superficie de memoria;
- al volver recorre el camino inverso;
- en el composer acompaña el campo activo como una línea de concentración;
- sus expansiones son breves, transform/opacity-first y limitadas en área;
- no habrá campo rojo persistente ni estela continua en móvil.

## 6. Sistema de movimiento

Toda animación debe comunicar al menos uno de estos principios: continuidad, profundidad, foco, transformación o feedback.

Tokens semánticos:

```css
--motion-instant: 100ms;
--motion-fast: 180ms;
--motion-standard: 320ms;
--motion-expressive: 560ms;
--motion-dream: 820ms;
```

API conceptual:

- `pageEnter` / `pageExit` para entrada y salida de escenas;
- `softReveal` para contenido que aparece sin reclamar foco;
- `dreamReveal` para la memoria nacida de una Perla;
- `pearlHover` / `pearlSelected` para estados de aproximación y foco;
- `memoryReturn` para Memoria → Perla;
- `ambientFloat` sólo para formas atmosféricas de baja prioridad.

Restricciones:

- priorizar `transform` y `opacity`;
- evitar animar grandes superficies con blur o filtros continuos;
- no usar rebotes exagerados ni zooms rápidos;
- suspender el loop de cursor cuando no hay interacción útil;
- en `prefers-reduced-motion: reduce`, eliminar paralaje, deriva y estelas largas;
- conservar visibilidad, focus, feedback y orden de lectura con movimiento reducido.

## 7. Estados de interacción

### Perla

Estados mínimos:

- `default`: punto de luz incrustado, no botón ornamental;
- `hover`: expansión mínima y cambio de contraste;
- `focus`: anillo visible y descripción accesible;
- `selected`: luz local, contexto circundante atenuado;
- `multiple`: densidad contenida y contador accesible.

El touch no dependerá de hover. Todas las Perlas serán alcanzables por teclado y tendrán etiqueta con fecha, título y cantidad.

### Composer

- focus visible y luz suave en el campo activo;
- borrador persistente en el navegador;
- guardar conserva el contexto del calendario;
- publicar nunca cierra el composer si falla;
- error inline con reintento y preservación del contenido;
- confirmación sutil, sin modal de éxito.

### Borrado

- confirmación contextual;
- eliminación local reversible durante una ventana breve;
- acción `Deshacer` visible y accesible;
- retiro público separado y protegido;
- operaciones serializadas para impedir que una respuesta antigua restaure o retire una memoria equivocada.

## 8. Privacidad y servicios

La memoria privada continúa en la cuenta autenticada. La publicación pública sólo podrá producir una proyección segura:

```text
Memoria privada → publishDream() → publicDreams/{publicId}
```

La proyección pública puede contener título, narrativa aprobada, fecha, tono, firma seudónima y fecha de publicación. Nunca debe contener UID, correo, `ownerId`, `sourceDreamId`, rutas privadas o identificadores internos.

El archivo público permanecerá congelado hasta validar:

- visitante sin permisos;
- propietario con permisos correctos;
- segunda cuenta sin acceso cruzado;
- publicación y retiro mediante función confiable;
- migración de documentos heredados;
- ausencia de identificadores internos;
- reporte y retiro reversible;
- smoke test de producción.

La edición privada no modifica una publicación existente automáticamente: publicar de nuevo será una decisión explícita.

## 9. Datos y recuperación

- migrar con versión explícita sin pérdida silenciosa;
- retener la versión anterior hasta validar el nuevo formato;
- detectar almacenamiento local corrupto y ofrecer recuperación;
- diferenciar carga, vacío, error y sincronización pendiente;
- evitar reemplazar ediciones locales con snapshots remotos obsoletos;
- no incluir fixtures como recuerdos iniciales de una persona.

## 10. Rendimiento

Objetivos iniciales:

- LCP menor de 2.5 s;
- CLS menor de 0.1;
- INP menor de 200 ms en las rutas principales;
- sin loops RAF activos cuando no aportan una interacción visible;
- sin animar toda la cuadrícula o paisaje a la vez;
- medir peso de scripts y coste de hidratación de la landing;
- verificar que la atmósfera no fuerce repaints costosos.

La implementación preferirá CSS y Motion para transform/opacity. No se añadirá WebGL, Three.js, GSAP ni un gestor global de animaciones.

## 11. Accesibilidad y responsive

Breakpoints de QA:

```text
320×568 · 390×844 · 768×1024 · 1366×768 · 1440×900 · 1920×1080
```

Requisitos:

- `lang="es"` y fechas estables `es-GT`;
- navegación por teclado en todas las decisiones;
- focus visible y orden de tabulación lógico;
- objetivos táctiles mínimos de 44 px;
- labels persistentes, no sólo placeholders;
- anuncios de estado para guardado, error y deshacer;
- sin overflow horizontal;
- touch sin dependencia de hover;
- reducción de atmósfera y ausencia de paralaje en móvil;
- reduced motion probado en landing, calendario, detalle y composer.

## 12. Plan de gates

1. **Base:** reconciliar documentación, estado real de servicios y Pages.
2. **Privacidad:** congelar archivo público, validar reglas y retirar proyecciones inseguras.
3. **Fiabilidad:** preservar composer ante fallos y serializar borrar/deshacer/retiro.
4. **Dirección editorial:** reducir landing a tres actos y hacer visibles las dos rutas.
5. **Paisaje temporal:** refinar Perlas, foco, múltiples sueños y retorno.
6. **Movimiento medido:** acotar la estela, validar reduced motion y medir rendimiento.
7. **Release candidate:** lint, typecheck, unitarias, reglas/emulador, E2E, axe, Lighthouse, build estático, smoke y evidencia visual.

El archivo público no se marca como listo por la existencia de una UI: requiere evidencia de servicio y privacidad.

## 13. Criterios de aceptación

- Una persona nueva entiende Onirc desde el primer pliegue.
- Las dos rutas principales están visibles sin scroll largo.
- La landing se percibe como tres actos, no como una secuencia interminable.
- El calendario se lee como paisaje temporal, no como tablero de tarjetas.
- La Perla se siente significativa y no como un objeto de juego.
- Perla → Memoria y Memoria → Perla conservan el contexto.
- Publicar falla de forma visible y recuperable.
- Borrar/deshacer no permite estados inconsistentes.
- El archivo público no expone identificadores internos.
- El movimiento reducido conserva jerarquía e interacción.
- Las rutas de GitHub Pages generan artefactos y smoke tests verificables.
- No se declara release candidate sin evidencia reproducible.

