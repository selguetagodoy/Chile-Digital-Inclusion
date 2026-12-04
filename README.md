# Chile Digital Inclusion

**Actualizacion de datos SUBTEL (rama main):** 2026-12-03. Corte 2026-09: 4.935.966 conexiones fijas, 22.913.065 moviles y 346 comunas (345 con datos; Antartica sin reporte). Las series mensuales incorporan las revisiones oficiales; las capas comunales de marzo y junio se conservan como vintages. [Fuentes y hashes SHA-256](data/subtel_sector_series/source_manifest_2026_09.csv) | [QA regional](data/fixed_infrastructure_2026/source_alignment_qa_2026_09.csv). Esta actualizacion de main no modifica el snapshot DOI v0.1.0.

![Research project header](assets/research-card.svg)

[![Data Package Integrity](https://github.com/selguetagodoy/Chile-Digital-Inclusion/actions/workflows/data-package.yml/badge.svg)](https://github.com/selguetagodoy/Chile-Digital-Inclusion/actions/workflows/data-package.yml)

**Latest release:** [v0.1.0](https://github.com/selguetagodoy/Chile-Digital-Inclusion/releases/tag/v0.1.0) · [Concept DOI: 10.5281/zenodo.22921190](https://doi.org/10.5281/zenodo.22921190) · [Version DOI: 10.5281/zenodo.22921191](https://doi.org/10.5281/zenodo.22921191)

**Fecha del snapshot citable:** 2026-09-23

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.22921190.svg)](https://doi.org/10.5281/zenodo.22921190)
[![Official Source Watch](https://github.com/selguetagodoy/Chile-Digital-Inclusion/actions/workflows/watch-official-sources.yml/badge.svg)](https://github.com/selguetagodoy/Chile-Digital-Inclusion/actions/workflows/watch-official-sources.yml)

**Public dataset landing page:** https://selguetagodoy.github.io/dataset-chile-digital-inclusion.html  
**Author:** [Sebastián Elgueta Godoy](https://selguetagodoy.github.io/)  
**Professional profile:** https://selguetagodoy.github.io/bio.html
**Thematic analysis:** [Inclusión y autonomía digital en Chile](https://selguetagodoy.github.io/inclusion-digital.html)

Repositorio abierto para analizar inclusión, exclusión y desigualdad digital en Chile a partir de Censo 2024, CASEN 2024, Encuestas de Acceso y Usos de Internet de SUBTEL, estadísticas sectoriales, registros públicos de redes móviles y fijas, conectividad educativa y calidad observada de red.

El proyecto no trata acceso a Internet como sinónimo de inclusión digital. Mantiene separadas la desconexión dura, el tipo de conexión, el equipamiento, las habilidades, los usos funcionales, las desigualdades sociales, la infraestructura territorial y el desempeño de las redes.

## Cobertura actual

La versión pública combina evidencia censal, encuestas sociales y de telecomunicaciones, estadísticas sectoriales, registros públicos 4G/5G, trazados RedAcceso, programas de conectividad educativa, desempeño observado de red, cartografía comunal y pipelines reproducibles.

### Censo 2024 — 346 comunas

`data/censo_2024/` incorpora una capa pública comunal con las **346 comunas de Chile**.

`communes_connectivity_2024.csv` contiene variables de identificación y conectividad por comuna: hogares totales, hogares sin Internet, dependencia móvil, teléfono móvil, computador, Internet fija, móvil y satelital, además de la composición urbano-rural.

`communes_social_context_2024.csv` agrega variables descriptivas del hogar y la vivienda: hacinamiento, tipo de tenencia, monoparentalidad, hogares con niños, niñas y adolescentes, personas mayores, discapacidad, jefatura femenina y hogares multigeneracionales.

La fuente es Censo 2024 y la capa pública integrada utilizada por el Atlas de la Desconexión Digital. `hogares_trampa_movil` es una proxy operacional del proyecto y no una categoría oficial del Censo.

### Maestro comunal integrado

`data/communal_master/chile_digital_inclusion_communes_2026.csv` es la base estructural de 346 comunas y 38 campos públicos.

`data/communal_master/chile_digital_inclusion_communes_2026_integrated.csv` integra desempeño Ookla fijo y móvil de Q1 y Q2 2026, variaciones Q4 2025 → Q1 2026 y Q1 → Q2 2026, registros públicos SUBTEL 4G/5G de marzo de 2025, presencia de capas públicas RedAcceso, Aulas Conectadas 2025 territorializado por RBD y conexiones fijas administrativas SUBTEL a marzo, junio y septiembre de 2026. Conserva las **346 comunas y contiene 145 variables**.

La versión pública excluye deliberadamente índices internos, scores, segmentaciones y ponderadores propietarios. El archivo es una base observable para mapas, rankings descriptivos y análisis reproducible; no es el Índice de Vulnerabilidad Digital.

Las variables están documentadas en `data/metadata/communal_master_dictionary.csv` y `docs/communal_master_dictionary.md`, con fuente, unidad estadística, unidad de medida, denominador o ponderador y advertencia de comparabilidad.

### Geografía

`geo/commune_codes.csv` contiene el catálogo de las 346 comunas y su jerarquía región–provincia–comuna.

`geo/chile_communes.geojson` contiene la cartografía comunal ligera en WGS84 generada desde la capa pública División Comunal de la Biblioteca del Congreso Nacional. El servicio utilizado entrega 345 polígonos. La comuna de Antártica (12202) permanece en el catálogo y en la base comunal, pero no tiene geometría en esa fuente. La diferencia está documentada en `geo/geometry_coverage.csv` y no se completa con una geometría inventada.

### CASEN Digital Master 2024

CASEN se mantiene como una capa de personas ponderadas y desigualdad social. Incluye estimación nacional, cuatro macrozonas, siete grupos de edad, 112 cruces región × edad, rankings regionales y comunales, las 52 comunas de la Región Metropolitana en variables de conectividad, conectividad por condición de pobreza, quintiles de ingreso y uso de Internet por sexo.

La estimación nacional representa 20.131.682 personas. Registra 97,49% con algún acceso a Internet, 71,83% con fijo, 24,62% solo móvil y 2,51% sin Internet. La carencia de conectividad digital multidimensional alcanza 12,96%.

| Macrozona | Fijo | Solo móvil | Sin Internet | Carencia digital |
|---|---:|---:|---:|---:|
| Centro | 77,11% | 20,36% | 1,89% | 10,53% |
| Norte | 67,51% | 28,64% | 2,41% | 14,82% |
| Sur | 61,31% | 32,62% | 4,33% | 17,94% |
| Austral | 57,59% | 36,47% | 3,72% | 19,54% |

### SUBTEL — serie armonizada

El repositorio incorpora una serie longitudinal curada de acceso, formas de conexión, dispositivos, frecuencia de uso, personas mayores y habilidades digitales.

El acceso pagado del hogar aumenta desde 70,2% en 2015 hasta 96,6% en 2025. El acceso fijo total pasa de 48,8% a 74,6%. En las olas comparables, la brecha urbano-rural se reduce desde 89,1% versus 76,7% en 2017 hasta 96,8% versus 95,1% en 2025.

Los hogares compuestos solo por personas mayores pasan de 54,6% de acceso en 2017 a 83,2% en 2025. La serie de habilidades 2023–2025 muestra que la expansión del acceso no elimina las diferencias de autonomía digital.

En 2025, el uso diario de Internet también muestra una diferencia etaria: **96,9%** entre 16–29 años, **97,0%** entre 30–44, **90,9%** entre 45–59 y **74,4%** entre personas de 60 años o más. La diferencia entre 30–44 y 60+ alcanza **22,6 puntos porcentuales**. Este indicador corresponde a uso personal en los últimos tres meses y se mantiene separado de las medidas de acceso del hogar.

El corte está publicado en `data/subtel_longitudinal/subtel_internet_use_by_age_2025.csv` y documentado en `docs/subtel_internet_use_by_age_2025.md`.

Los archivos curados están en `data/subtel_longitudinal/`.

### SUBTEL — acceso segmentado

`data/subtel_segments/` reconstruye directamente desde los SAV oficiales el acceso propio y pagado a Internet en el hogar para 2015, 2016, 2017, 2023, 2024 y 2025.

El pipeline publica **127 tabulados agregados** y usa el factor de expansión de hogar específico de cada ola. Incluye estimación nacional de control, acceso por región y urbano/rural en las seis olas, además de quintil/GSE en 2015–2017 cuando existe una categoría explícita verificable.

Las cifras nacionales recalculadas reproducen la serie publicada con diferencias entre -0,31 y +0,05 puntos porcentuales. Para 2023–2025 no se reconstruyen quintiles desde tramos de ingreso cuando la base no entrega una categoría socioeconómica explícita y defendible.

### Asequibilidad digital — SUBTEL 2023–2025

`data/affordability/` agrega una capa de asequibilidad desde las propias encuestas SUBTEL. El repositorio distingue esta evidencia de los precios comerciales.

`subtel_willingness_to_pay_2023_2025.csv` resume disposición máxima a pagar por conexión a Internet. En 2024 y 2025 separa fija y móvil; 2023 se mantiene como conexión no especificada porque la formulación no hace la misma distinción. Se publican media, mediana y percentiles ponderados.

`subtel_cost_barriers_2023_2025.csv` mide costo del equipo, costo elevado del servicio fijo y percepción de que la fija es más cara que la móvil dentro del universo que responde el bloque de no contratación de banda ancha fija. El enrutamiento de ese bloque varía entre olas, por lo que no se fuerza una tendencia longitudinal.

No se construye un índice de asequibilidad ni se divide por ingreso sin una definición longitudinal homogénea. La capa representa disposición declarada a pagar y barreras de costo, no tarifa contratada ni gasto real del hogar.

### SUBTEL — contexto sectorial 1S 2026

`data/subtel_sector_2026/sector_snapshot_2026q1.csv` conserva el cierre sectorial de marzo de 2026 y `data/subtel_sector_2026/sector_snapshot_2026q2.csv` incorpora el cierre de junio de 2026 publicado por SUBTEL.

A junio de 2026 el snapshot oficial registra **4.900.369 accesos de Internet fijo**, **10.818.497 conexiones 5G**, **11,446 millones de conexiones 4G** y una brecha 4G–5G de **627.503 conexiones**. La fibra óptica representa **87,3%** de las conexiones fijas.

La penetración sectorial estimada de Internet fijo alcanza **70,36% de los hogares**, con **77,3% urbano** y **25,5% rural**. Esta medida usa conexiones residenciales y hogares del Censo 2024; permanece separada de las estimaciones de acceso provenientes de encuestas de hogares.

El tráfico acumulado de doce meses llega a **37,1211 EB fijo** y **7,7593 EB móvil**. Los snapshots, fuentes y discrepancias editoriales están documentados en `docs/subtel_sector_snapshot_2026q2.md`.

### Redes móviles 4G/5G — SUBTEL marzo 2025

`data/mobile_coverage_2025/` incorpora los servicios ArcGIS públicos de Claro, Entel, Movistar y WOM para 4G y 5G.

El catálogo fuente identifica **28.265 registros puntuales**: 22.803 asociados a 4G y 5.462 a 5G. La asignación espacial comunal recupera **28.224 registros**, equivalentes a 99,85% del total disponible. De ellos, 22.766 corresponden a 4G y 5.458 a 5G.

La capa integrada muestra **338 comunas con al menos un registro 5G** y **37 comunas con registros 5G de los cuatro operadores**.

Estos conteos no son torres físicas únicas ni porcentajes de cobertura geográfica o poblacional. Una ubicación puede contener múltiples registros y la existencia de un punto dentro de una comuna no demuestra cobertura homogénea en todo su territorio.

Productos principales:

- `service_catalog.csv` — catálogo y conteo de los ocho servicios públicos
- `commune_operator_technology_points_2025_03.csv` — comuna × operador × tecnología
- `commune_mobile_network_points_2025_03.csv` — tabla ancha comunal
- `spatial_assignment_coverage.csv` — control de asignación espacial

La metodología está en `docs/subtel_mobile_network_points_2025.md`.

### Conexiones fijas por comuna — SUBTEL junio 2026

`data/fixed_infrastructure_2026/` conserva el corte histórico de marzo y agrega el corte comunal vigente de **junio de 2026** desde las hojas oficiales `7.11.CO_FIJAS_COMUNA` y `7.11.1.CO_FIJAS_RES_COMUNA` del workbook SUBTEL actualizado a junio.

La reconstrucción mantiene la regla validada de bloques regionales definidos por fórmulas de subtotal. Para junio, las **32 verificaciones regionales** —16 regiones × conexiones totales/residenciales— concilian con delta cero. Se recuperan valores numéricos para **345 de 346 comunas**; Antártica (12202) continúa explícitamente vacía en la fuente y se conserva como `source_blank`.

El corte comunal suma exactamente **4.900.369 conexiones fijas**, igual al total nacional oficial de junio de 2026. El archivo principal es `data/fixed_infrastructure_2026/commune_fixed_connections_2026_06.csv`; la trazabilidad incluye `source_alignment_qa_2026_06.csv`, `source_row_mapping_2026_06.csv` y `extraction_manifest_2026_06.csv`.

El maestro integrado conserva simultáneamente los campos de marzo y agrega cinco campos `2026m06`: conexiones fijas totales, residenciales, participación residencial, intensidad residencial por 100 hogares del Censo 2024 y estado de fuente. La intensidad por 100 hogares es un indicador administrativo descriptivo y no una tasa de cobertura.

### Infraestructura fija pública — SUBTEL RedAcceso

`data/fixed_access_infrastructure/` inventaría los servicios públicos `RedAcceso` del servidor ArcGIS de SUBTEL. El catálogo actual identifica seis capas lineales accesibles sin token, correspondientes a Claro, Entel, Infraco y VTR, con **507.059 registros lineales consultables** en conjunto.

La capa de presencia comunal ejecuta **2.076 consultas espaciales** —346 comunas × 6 capas— sin fallas y detecta **307 comunas con al menos una capa RedAcceso pública**. El máximo observado es cuatro operadores/entidades presentes en una comuna.

El maestro integrado incorpora solo dos campos robustos: número de capas públicas presentes y número de operadores/entidades presentes. Los conteos por servicio quedan en la carpeta técnica.

`RedAcceso` no se interpreta como porcentaje de cobertura, hogares pasados por fibra ni disponibilidad comercial en una dirección. Los servicios `Of468_CTR_RedAcceso` y `Of468_Mundo_RedAcceso` fueron descubiertos pero actualmente exigen token; quedan registrados y excluidos, sin intentar eludir ese control de acceso.

La metodología y la frontera de interpretación están en `docs/subtel_fixed_access_linework.md`.

### Conectividad educativa — Mineduc 2025/2026

`data/education_connectivity_2026/` incorpora programas y registros administrativos oficiales de conectividad e infraestructura digital educativa.

Para Aulas Conectadas 2025 se procesa la planilla oficial de Mineduc con **793 RBD únicos**: **700 establecimientos seleccionados** y **93 en lista de espera**. Los RBD se cruzan exclusivamente con el Directorio Oficial de Establecimientos Educacionales 2025, que contiene 16.768 establecimientos de datos.

El cruce logra **793 de 793 RBD, equivalente a 100% de match**, sin duplicados ni establecimientos sin resolver. Los 700 seleccionados se distribuyen en **196 comunas**. El resumen comunal mantiene seleccionados, lista de espera, seleccionados rurales, matrícula administrativa de los establecimientos y disponibilidad de coordenadas.

La selección en un programa no equivale a conectividad ya instalada ni a acceso domiciliario de los estudiantes. La suma de matrícula describe el tamaño de los establecimientos seleccionados y no el número de estudiantes efectivamente beneficiados.

La metodología completa está en `docs/education_connectivity_2026.md`.

### SUBTEL — procesamiento de bases oficiales

Además de las series curadas, el repositorio procesa directamente las bases públicas SPSS/SAV de SUBTEL. Actualmente cubre una base histórica de 2008 y las bases disponibles entre 2011 y 2025.

El pipeline descarga temporalmente las fuentes oficiales y publica únicamente resultados agregados. Los archivos originales no quedan almacenados en el repositorio.

La infraestructura ha inventariado:

- **4.844 variables** de cuestionarios y bases oficiales
- **7.743 filas categóricas agregadas** antes de la capa de ponderación
- **6.812 distribuciones con ponderación de hogar y/o persona** para las bases 2011–2025
- factores de expansión diferenciados por universo estadístico
- clasificación temática de miles de variables para construir series comparables
- supresión automática de categorías con menos de 30 casos sin ponderar

Directorios principales:

```text
data/subtel_longitudinal/    series curadas
data/subtel_segments/        acceso ponderado por región, zona y grupo socioeconómico verificable
data/subtel_microdata/       inventario, diccionario, distribuciones y crosswalk
data/subtel_weighted/        estimaciones ponderadas de hogar y persona
data/subtel_2008/            perfil agregado de la base histórica 2008
data/subtel_2011_person/     recuperación agregada del archivo de personas 2011
```

El catálogo de bases procesadas está en `data/subtel_microdata/processed_base_catalog.csv` y la metodología completa en `docs/subtel_microdata_pipeline.md`.

### Serie administrativa SUBTEL — 2000/2009–junio 2026

`data/subtel_sector_series/` normaliza los cuatro XLSX oficiales de SUBTEL con cierre en **junio de 2026**: conexiones fijas, conexiones móviles por tecnología, tráfico móvil y tráfico fijo.

La tabla canónica `sector_core_monthly_long.csv` conserva el rango efectivo de cada fuente. Las conexiones fijas contienen observaciones desde diciembre de 2000; la tecnología móvil desde diciembre de 2009; el tráfico móvil desde junio de 2017 y el tráfico fijo desde enero de 2019. No se interpolan períodos anteriores.

El corte mensual de junio de 2026 registra **4.900.369 conexiones fijas**, **22.620.235 conexiones móviles totales**, **11.446.039 conexiones 4G** y **10.818.497 conexiones 5G**. La hoja tecnológica fija registra **4.275.932 conexiones FTTX/fibra**, equivalentes a **87,257%** del total.

La hoja fija contiene cierres anuales de diciembre que se solapan con la serie mensual desde 2010. El pipeline elimina ese doble registro y conserva una sola observación por período: el QA final registra **208 filas y 208 períodos únicos** para conexiones fijas.

Los workbooks más recientes pueden revisar cifras previamente publicadas. El repositorio trata el XLSX vigente como vintage canónico para la serie longitudinal y conserva los snapshots históricos con su cifra original y procedencia. La metodología y los controles están en `docs/subtel_sector_longitudinal.md` y `data/subtel_sector_series/series_qa.csv`.

### OTI — velocidad fija regional, enero 2026

`data/oti_2026/regional_fixed_speed_2026_01.csv` incorpora la publicación oficial SUBTEL/OTI para las **16 regiones**, basada en **752.626 mediciones** de Internet fijo realizadas durante enero de 2026.

La capa se mantiene a nivel regional y no se replica dentro de las 346 filas del maestro comunal. OTI y Ookla permanecen como instrumentos separados: tienen fuentes, mecanismos de medición y agregaciones distintas, por lo que sus valores no deben tratarse como una misma serie.

La metodología y la inconsistencia editorial de fecha presente en la página fuente están documentadas en `docs/oti_fixed_speed_2026.md`.

### Calidad observada — Ookla Q1–Q3 2026

El repositorio incorpora Q1, Q2 y Q3 2026 de Chile desde los Parquet oficiales de Ookla Open Data. El pipeline filtra los tiles globales y calcula indicadores nacionales ponderados por número de tests. Q4 2025 se conserva como control comparable para medir el primer cambio trimestral hacia Q1.

| Red | Q1 descarga | Q2 descarga | Q3 descarga | Δ Q2→Q3 | Q3 carga | Q3 latencia |
|---|---:|---:|---:|---:|---:|---:|
| Fija | 397,329 Mbps | 421,067 Mbps | **422,733 Mbps** | +0,396% | 364,356 Mbps | 9,281 ms |
| Móvil | 98,869 Mbps | 95,329 Mbps | **90,920 Mbps** | −4,625% | 20,343 Mbps | 36,679 ms |

`data/ookla/territorial/` lleva la misma lógica al territorio y publica ambos cortes. Q2 contiene **683 filas comuna × red**; Q3 contiene **681 filas comuna × red** y **32 filas región × red**. Los indicadores Q3 del maestro utilizan la misma ventana julio–septiembre de 2026. Los archivos de control preservan Q4 2025 → Q1 2026 y Q1 → Q2 2026 como comparaciones separadas, sin tratarlas como una serie continua ajena a la metodología de cada corte.

La asignación espacial usa el centroide del tile dentro del polígono comunal BCN. El control de cobertura muestra que aproximadamente 99% de los tests queda asignado a una comuna.

Ookla mide desempeño donde existieron tests. Complementa, pero no reemplaza, las fuentes de acceso, adopción e infraestructura.

### Inteligencia estratégica sectorial — competencia, resiliencia y nuevos negocios (2026)

`data/sector_strategy_2026/` incorpora una capa derivada y trazable de **10 cruces de operador × servicio** (cuotas, conexiones y tráfico de junio 2025–2026), **6 cruces comunales de Coquimbo** (interrupciones oficiales de agosto con Ookla Q3 y Censo/SUBTEL) y **14 registros de acontecimientos oficiales** (5G privado industrial, FDT, cumplimiento, seguridad física y resiliencia). Incluye **14 controles de calidad** con resultado PASS.

La comparación de tráfico y conexiones no constituye ARPU ni evaluación de rentabilidad. Las interrupciones de antenas son fotografías de emergencia y **no prueban causalidad** con la velocidad observada durante Q3. La banda 2.300–2.360 MHz representa **60 MHz totales**, es decir **20 MHz adicionales** al rango anterior; los pilotos industriales no son contratos realizados. El registro de portabilidad permanece en Q2 2026 hasta obtener un cierre Q3 oficial verificable.

**Datos, reglas y fuentes:** [Inteligencia estratégica 2026](data/sector_strategy_2026/README.md) · [Cuotas, conexiones y tráfico](data/sector_strategy_2026/operator_market_traffic_bridge_2025_2026.csv) · [Resiliencia y Ookla Coquimbo](data/sector_strategy_2026/coquimbo_resilience_ookla_q3_2026.csv) · [Eventos oficiales](data/sector_strategy_2026/official_strategic_events_2026.csv) · [QA](data/sector_strategy_2026/qa_summary.csv).

### Economía sectorial — ingresos, EBITDA y CAPEX (2024–2026)

`data/economics/telecom_financials_2024_2026.csv` incorpora **17 observaciones financieras** de Entel, GTD, WOM, América Móvil/ClaroVTR y Mundo, basadas en reportes de emisores, estados financieros, comunicados reproducidos y un informe de clasificación de riesgo. Contiene períodos históricos 2024, 2025 y hasta septiembre de 2026, según disponibilidad.

La capa registra ingresos, EBITDA, margen, CAPEX, EBIT, resultado neto y una razón de apalancamiento reportada cuando están comprobados. **El perímetro es obligatorio**: Entel Chile y WOM no deben confundirse con GTD consolidado (internacional) ni con el Cono Sur de América Móvil (Chile, Paraguay y Uruguay). Mundo usa EBITDA ajustado por S&P y WOM informa EBITDA ajustado empresarial. Una celda vacía representa **no disponible / no verificado**, no cero.

Los resultados son **empresa o grupo × período × perímetro**, no datos comunales: **no se añaden a las 346 comunas** ni se agregan como si representaran los ingresos totales del mercado chileno. La tabla pública del dashboard presenta últimos cortes por perímetro o todos los períodos; cada observación conserva enlace directo a su evidencia.

**Datos y metodología:** [CSV económico-financiero](data/economics/telecom_financials_2024_2026.csv) · [Diccionario, metodología y fuentes](data/economics/README.md) · [Validador](scripts/validate_telecom_financials.py). Ejecución local: `python scripts/validate_telecom_financials.py`. La capa está en `main` y no reemplaza retrospectivamente el snapshot citable de Zenodo indicado en este README.

## Dashboard

El repositorio incluye una interfaz estática en:

```text
index.html
assets/dashboard.css
assets/dashboard.js
```

La vista carga el maestro comunal integrado y el GeoJSON. Permite cambiar indicador, buscar comunas, revisar rankings y abrir una ficha territorial con conectividad, equipamiento, contexto social, registros 4G/5G, presencia RedAcceso, Aulas Conectadas y desempeño Ookla. También muestra un contexto sectorial nacional con fuentes actualizadas hasta junio de 2026.

El código está listo para alojamiento estático. El workflow `.github/workflows/deploy-pages.yml` quedó preparado para GitHub Pages, pero el sitio debe habilitarse una vez en la configuración del repositorio antes de ejecutar el despliegue manual.

## Estructura analítica

```text
Chile-Digital-Inclusion/
├── index.html
├── assets/
│   ├── dashboard.css
│   └── dashboard.js
├── data/
│   ├── affordability/
│   ├── censo_2024/
│   ├── communal_master/
│   ├── metadata/
│   ├── mobile_coverage_2025/
│   ├── fixed_access_infrastructure/
│   ├── education_connectivity_2026/
│   ├── oti_2026/
│   ├── subtel_sector_2026/
│   ├── subtel_sector_series/
│   ├── subtel_longitudinal/
│   ├── subtel_segments/
│   ├── subtel_microdata/
│   ├── subtel_weighted/
│   └── ookla/
│       └── territorial/
├── geo/
│   ├── commune_codes.csv
│   ├── chile_communes.geojson
│   └── geometry_coverage.csv
├── docs/
├── scripts/
└── .github/workflows/
```

## Auditoría y metadata del release

El repositorio mantiene un contrato de publicación legible por máquinas:

- `data/metadata/layer_catalog.csv` documenta **20 capas**, de las cuales **19 son canónicas** y una corresponde a auditoría geométrica RedAcceso.
- `data/metadata/release_manifest.csv` inventaría los archivos públicos con tamaño, dimensiones CSV cuando corresponde y checksum SHA-256.
- `data/metadata/public_release_validation.csv` registra los controles estructurales de la última validación automática.
- `docs/reproducibility.md` describe el DAG de reconstrucción, dependencias, universos estadísticos y orden recomendado de actualización.

Los archivos autogenerados de metadata no se incluyen a sí mismos en el manifest, evitando checksums autorreferentes y ejecuciones recursivas.

## Reproducibilidad

Los workflows de GitHub Actions vuelven a descargar o consultar las fuentes públicas y reconstruyen los productos derivados. Para SUBTEL, los SAV/ZIP viven únicamente durante la ejecución del workflow. Para Ookla, los Parquet globales se descargan y se recortan a Chile. Los registros 4G/5G se consultan desde los servicios ArcGIS públicos de SUBTEL. La cartografía comunal se reconstruye desde el servicio público de la Biblioteca del Congreso.

Los principales productos derivados tienen pipelines independientes para:

- descarga y perfilado de bases SUBTEL
- ponderación de hogar y persona
- clasificación y crosswalk de variables
- acceso SUBTEL segmentado
- asequibilidad SUBTEL desde disposición a pagar y barreras de costo
- snapshots sectoriales SUBTEL Q1 y Q2 2026
- catálogo de servicios 4G/5G SUBTEL
- agregación espacial de registros móviles por comuna
- integración de infraestructura móvil al maestro comunal
- descubrimiento, catálogo y presencia comunal de capas RedAcceso SUBTEL
- descarga y normalización de Aulas Conectadas 2025
- crosswalk oficial RBD → comuna mediante el Directorio Mineduc 2025
- integración educativa al maestro comunal
- descarga y control trimestral Ookla
- agregación Ookla comunal y regional
- cartografía comunal
- diccionario del maestro integrado

## Cómo leer los datos

No deben compararse directamente universos distintos. Censo trabaja principalmente con hogares. CASEN utiliza personas ponderadas. SUBTEL contiene preguntas de hogar y de persona dentro de una misma encuesta y también estadísticas administrativas o sectoriales. Ookla representa tests observados. Los servicios ArcGIS 4G/5G representan registros puntuales de red.

Los faltantes se mantienen como faltantes. No se interpolan preguntas inexistentes ni se fuerza continuidad cuando cambia el cuestionario, el período de recuerdo o la población de referencia.

Las estimaciones territoriales de encuestas deben interpretarse considerando diseño muestral y tamaño efectivo. Para volumen estructural de desconexión territorial, Censo 2024 sigue siendo la referencia principal.

La presencia de registros 4G/5G no debe convertirse mecánicamente en cobertura. Un análisis de cobertura requiere una geometría o modelo de propagación y un denominador explícito de superficie, población u hogares.

## Fuentes principales

- Instituto Nacional de Estadísticas — Censo de Población y Vivienda 2024
- Ministerio de Desarrollo Social y Familia — CASEN 2024
- Subsecretaría de Telecomunicaciones — Encuestas de Acceso y Usos de Internet, estadísticas sectoriales y servicios cartográficos públicos
- Biblioteca del Congreso Nacional — cartografía comunal
- Ookla Open Data — calidad observada de red
- Atlas de la Desconexión Digital de Chile 2026 — capa integrada pública

## Frontera de publicación

La versión pública contiene datos agregados y trazables. No incorpora registros personales, identificadores directos, respuestas abiertas, microdatos originales de encuesta, índices internos ni el Índice de Vulnerabilidad Digital completo.

Los datos derivados de Ookla en `data/ookla/` se mantienen bajo los términos de licencia de la fuente.

## Provenance and source monitoring

The project now documents its canonical evidence hierarchy in [SOURCE_OF_TRUTH.md](SOURCE_OF_TRUTH.md). Source identities are registered in `data/source_registry.csv`; monitored publication endpoints and change-detection rules live in `config/source_watch.csv` and [docs/source_watch.md](docs/source_watch.md).

The existing watcher detects changes in official publication pages but **never promotes new values automatically**. Any update must pass human review for reference period, universe, methodology, unit, precision and vintage compatibility before it can enter a canonical layer.

## Autor

**[Sebastián Elgueta Godoy](https://selguetagodoy.github.io/)**  
Sociología · políticas públicas · telecomunicaciones · infraestructura digital · inclusión digital.

[Investigación](https://selguetagodoy.github.io/investigacion.html) · [Publicaciones](https://selguetagodoy.github.io/publicaciones.html) · [LinkedIn](https://cl.linkedin.com/in/sebastian-elgueta-godoy)


## Citation and metadata

- [CITATION.md](CITATION.md) — copy-ready human citation guide
- [CITATION.cff](CITATION.cff) — GitHub/academic citation metadata
- [CITATION.bib](CITATION.bib) — BibTeX citation
- [codemeta.json](codemeta.json) — machine-readable research metadata
- [ro-crate-metadata.json](ro-crate-metadata.json) — RO-Crate 1.2 research object metadata
- [datapackage.json](datapackage.json) — machine-readable public data resources
- [PUBLIC_RESOURCES.md](PUBLIC_RESOURCES.md) — human-readable index of declared public resources
- [NOTICE.md](NOTICE.md) — authorship and third-party reuse boundaries
- [CHANGELOG.md](CHANGELOG.md) — version history and documented changes
- [CONTRIBUTING.md](CONTRIBUTING.md) — evidence requirements for corrections and updates
- [RELEASE_POLICY.md](RELEASE_POLICY.md) — versioning and Zenodo archival policy

## Related research

- [Atlas de la Desconexión Digital de Chile](https://selguetagodoy.github.io/atlas-desconexion-digital-chile.html) — territorial interpretation of digital exclusion and vulnerability.
- [Velocidades de Internet](https://selguetagodoy.github.io/dataset-velocidades-internet.html) — longitudinal Internet performance evidence.
- [Latin America Digital Infrastructure](https://selguetagodoy.github.io/dataset-latin-america-digital-infrastructure.html) — regional infrastructure benchmark.



### Ookla Q3 2026 — julio a septiembre

Nuevas observaciones de Ookla Open Data publicadas el 9 de octubre de 2026; promedios nacionales ponderados por tests y asignación territorial por centroide a polígonos BCN. No son estimaciones de cobertura ni de penetración.

| Red | Descarga (Mbps) | Carga (Mbps) | Latencia (ms) | Tests |
|---|---:|---:|---:|---:|
| fixed | 422.73 | 364.36 | 9.28 | 637455 |
| mobile | 90.92 | 20.34 | 36.68 | 137207 |

Datos publicados en data/ookla: resumen Q3, control Q2–Q3, serie 2024Q1–2026Q3, agregados comunales y regionales Q3, comparación territorial y rankings; se conservan todos los archivos históricos Q1 y Q2.

### Actualización de septiembre de 2026 — SUBTEL (publicada el 2 de diciembre de 2026)

La rama main incorpora 4.935.966 conexiones fijas, 22.913.065 móviles (2G–5G), 11.323.267 accesos 5G y 88,4% de fibra. La capa administrativa comunal cubre 345 de 346 comunas, con Antártica sin dato publicado. Las estimaciones de penetración fija de hogares son 70,7% nacional, 77,6% urbana y 26,8% rural. Estos indicadores no sustituyen las mediciones censales ni el índice del Atlas.

- [Resumen sectorial Q3](data/subtel_sector_2026/sector_snapshot_2026q3.csv)
- [Serie longitudinal](data/subtel_sector_series/sector_core_monthly_long.csv)
- [Capa comunal septiembre](data/fixed_infrastructure_2026/commune_fixed_connections_2026_09.csv)
- [Trazabilidad de los cuatro XLSX originales](data/subtel_sector_series/source_manifest_2026_09.csv)
- [Fuente oficial SUBTEL](https://www.subtel.gob.cl/estudios-y-estadisticas/internet/)

Se mantienen las capas de marzo y junio como cortes históricos; el DOI de la publicación original no se modifica. La columna histórica annual_growth_pct en conexiones fijas reproduce el encabezado de SUBTEL; su valor de septiembre coincide con la variación mensual, por lo que para comparaciones interanuales debe utilizarse el cálculo explícito del snapshot Q3.
