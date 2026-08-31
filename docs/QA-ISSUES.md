# Onirc — Issues de QA para cerrar la release

Fecha: 30 de agosto de 2026

## Mitigados en código

| Severidad | Ruta / área | Reproducción | Disposición |
| --- | --- | --- | --- |
| P0 | `publicDreams` | Intentar leer o escribir una proyección desde el SDK del navegador | Firestore deniega; el Worker filtra allow-list v2; cubierto por reglas y schema tests. |
| P0 | Crear/publicar | Forzar un fallo de publicación después de guardar | La memoria privada y el formulario se conservan; el reintento no duplica el registro. |
| P1 | Calendario → detalle | Abrir una Perla, volver y revisar el origen | URL conserva `month`; el foco vuelve a la Perla; cubierto en Playwright. |
| P1 | Portada móvil | Abrir en 320×568 | Las dos rutas principales caben en el primer viewport; se verifica sin overflow. |
| P1 | Movimiento idle | Dejar la portada quieta | La estela se asienta y detiene su RAF; reduced motion elimina la deriva. |
| P2 | Archivo congelado | Abrir `/explorar/` sin configuración confiable | Mensaje explícito y retorno a calendario privado; no se activa por flag aislado. |

## Abiertos antes de promoción

| Severidad | Tema | Reproducción / evidencia requerida | Disposición |
| --- | --- | --- | --- |
| P0 | Worker de producción | Health, publicar, retirar y reportar con sesión Firebase real | Bloquea archivo público; desplegar sólo con secretos protegidos. |
| P0 | Retiro heredado | Ejecutar `retire-legacy` por todas las páginas y auditar `publicDreams` | No activar feed hasta terminar y conservar evidencia. |
| P0 | Reglas Firestore | `npm run test:rules` con emulador y Java 21 | Debe pasar visitante, propietario, segunda cuenta y acceso directo. |
| P1 | Pages | Verificar SHA de `main`, `/`, `/calendar/` y `/explorar/` tras merge | Ejecutar smoke test del workflow. |
| P1 | Auth real | Google y correo/contraseña desde dominio Pages en dos dispositivos | Confirmar sincronización sin mezclar cuentas. |
| P1 | Visual publicado | Revisar 320, 390, 768, 1366, 1440 y 1920 px | Adjuntar capturas y consola limpia. |
| P1 | Rendimiento | Ejecutar `npm run qa:lighthouse` sobre build actual | Registrar scores y cualquier regresión de blur/estela. |
| P2 | Comprensión | Cinco sesiones cualitativas, una con lector de pantalla | Ajustar copy sólo si se pierde la metáfora o la acción. |

## Regla de cierre

No se suprimen fallos para conseguir un check verde. Cada P0/P1 debe tener evidencia reproducible o permanecer explícitamente abierto.
