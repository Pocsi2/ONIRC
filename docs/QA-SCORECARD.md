# Onirc — Scorecard de QA

Fecha: 30 de agosto de 2026
Rama: `codex/archivo-vivo-design`
Release: «Archivo de luz» — candidata, no promovida

## Evidencia reproducible de esta rama

| Gate | Estado | Evidencia |
| --- | --- | --- |
| Build estático | PASS | `npm run build`; se generan `/`, `/calendar/` y `/explorar/`. |
| Lint | PASS | `npm run lint`. |
| TypeScript | PASS | `npm run typecheck`. |
| Unitarias | PASS | `npm test`; incluye store, schema público, cola de mutaciones, errores y motion. |
| Worker | PASS local | `npm run worker:check`; contratos del Worker sin secretos. |
| Reglas Firestore | PENDIENTE DE EJECUCIÓN LOCAL | `npm run test:rules` requiere Firestore Emulator/Java; CI lo ejecuta. |
| E2E de rutas | PASS | `tests/e2e/release.spec.ts`: rutas estáticas, archivo congelado, retorno seguro y matriz responsive. |
| E2E de producto | PASS | `tests/e2e/onirc.spec.ts`: crear, editar, borrar/deshacer, colección, foco, reduced motion, borrador y frontera de publicación. |
| E2E de portada | PASS | `tests/e2e/landing.spec.ts`: tres actos, dos rutas en primer viewport, axe, reduced motion y entrada rápida. |
| Privacidad pública | PASS en contrato / INACTIVA en producción | Allow-list exacta en cliente/Worker; Firestore niega acceso directo; estado público sigue congelado. |
| Lighthouse | PENDIENTE | Ejecutar `npm run qa:lighthouse` y adjuntar reportes generados. |

## Matriz de viewport

La prueba de release verifica sin overflow y sin violaciones axe en 320×568, 390×844, 768×1024, 1366×768, 1440×900 y 1920×1080 para el calendario. La portada tiene cobertura dedicada en 320×568 y 390×844.

## Criterio de promoción

No se declara una release candidata pública hasta que estén en PASS:

1. reglas Firestore con emulador;
2. Worker con secretos fuera del repositorio;
3. retiro heredado completo;
4. pruebas reales de Google/correo, publicación, retiro y reporte;
5. Lighthouse y revisión visual humana en la matriz completa;
6. consola limpia en Pages.

## Decisión

El código local está preparado y probado para revisión. La publicación sigue congelada deliberadamente; ningún gate externo se infiere por el hecho de que compile.
