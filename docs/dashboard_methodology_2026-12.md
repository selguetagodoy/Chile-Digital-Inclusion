# Visualizador de conectividad: reglas de lectura y reconciliaciones (auditoría 2026-12)

El visualizador público se publica en TechScope Chile: <https://selguetagodoy.github.io/techscope-chile/conectividad/>. La página de este repositorio se conserva para referencias académicas e incluye `rel=canonical` hacia esa ruta.

## Estados del mapa

| Estado | Regla | Representación |
|---|---|---|
| Valor | dato numérico válido | color por quintiles comunales (por defecto) o escala continua |
| Valor cero | 0 observado en indicadores de conteo (registros, operadores, conexiones) | color arena propio |
| Sin información | celda vacía en la fuente | trama diagonal gris |
| Muestra insuficiente | Ookla con menos tests que el mínimo elegido (30 por defecto) | trama punteada |
| Fuera de filtro | comuna fuera de la región filtrada | gris muy claro |
| Seleccionada | comuna activa | contorno oscuro |

El mismo resolvedor de valor alimenta mapa, ranking, ficha, comparador y exportaciones, de modo que un filtro de muestra no produce resultados contradictorios entre vistas.

Para variaciones trimestrales de Ookla se exige el mínimo de tests en ambos trimestres.

## Reconciliaciones verificadas (corte SUBTEL sep-2026 / Ookla Q3 2026)

| Cifra | Repositorio | Fuente original | Resultado |
|---|---|---|---|
| Conexiones 5G | 11.323.267 | Informe del Sector Telecomunicaciones sep-26: 11.323.267 (+28,8% a/a) | coincide |
| Conexiones 4G | 11.261.353 | 11.261 miles (−14,5% a/a) | coincide |
| Internet móvil | 22.913.065 (2G–5G) | 22.886 miles (3G+4G+5G) | diferencia = 26.661 accesos 2G; universos distintos, documentado |
| Conexiones fijas | 4.935.966 | 4.935.966 | coincide |
| Fibra | 4.363.160 · 88,4% | 4.363.160 · 88,4% | coincide |
| Penetración fija hogares | 70,7% / 77,6% / 26,8% | 70,7% / 77,6% / 26,8% | coincide |
| Hogares (Censo) | 6.622.597 (suma comunal de la capa Atlas) | INE: 6.596.527 hogares censados | +26.070 (+0,4%); diferencia de universo de la capa de origen, pendiente de documentar en la capa Atlas |
| 5G mar-2026 en la serie | 10.443.472 | Informe mar-26: 10.367.754 | diferencia atribuible a revisión publicada en series posteriores; no hay registro de vintages que lo confirme |
| Ookla móvil Q3 2026 | 90,92 Mbps nacional | recomputado desde tiles comunales: 90,88 Mbps | 99,5% de los tests móviles y 99,6% de los fijos quedan asignados a comunas |

## Limitaciones vigentes

- Ookla Open Data (CC BY-NC-SA 4.0) son pruebas voluntarias, de todas las tecnologías móviles; no representan a la población ni a la red 5G. Ookla advierte que los agregados pueden re-agregarse entre descargas.
- 23 comunas tienen menos de 30 tests móviles en Q3 2026; por eso el mínimo por defecto es 30.
- Los registros SUBTEL 4G/5G son de marzo de 2025 y no equivalen a torres únicas ni a cobertura.
- No existe un registro de revisiones (vintages) de las series SUBTEL; se recomienda conservar cada archivo oficial descargado con su SHA-256 (ya presente en `source_manifest_2026_09.csv`) y agregar una tabla de revisiones.

## Geometría web

`geo/chile_communes_web.geojson` (1,1 MB) se deriva de `geo/chile_communes.geojson` (8,7 MB) con `scripts/build_commune_geo_web.py`: simplificación Visvalingam ponderada al 12%, topología compartida preservada, precisión 1e-4°. Solo para visualización; el análisis espacial debe usar la capa completa.
