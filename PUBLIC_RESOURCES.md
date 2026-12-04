# Public resources

This index lists the public resources declared in [`datapackage.json`](datapackage.json). It is intentionally narrower than the full repository tree.

**Project:** Chile Digital Inclusion  
**Working package version:** 0.1.0 (main; updates after archived release)
**Canonical landing:** https://selguetagodoy.github.io/dataset-chile-digital-inclusion.html  
**Archived version DOI:** https://doi.org/10.5281/zenodo.22921191 (archived snapshot; not a claim that 2026 financial additions are included)

| Resource | Path | Format | Size | Git blob SHA |
|---|---|---|---:|---|
| communal-master-integrated | [`data/communal_master/chile_digital_inclusion_communes_2026_integrated.csv`](data/communal_master/chile_digital_inclusion_communes_2026_integrated.csv) | csv | 327,439 bytes | `fb42acef624121c727654be2cb865a50c2c6f912` |
| communal-master-dictionary | [`data/metadata/communal_master_dictionary.csv`](data/metadata/communal_master_dictionary.csv) | csv | 51,905 bytes | `684957b747efec9e792968db714455b2e5f32c50` |
| layer-catalog | [`data/metadata/layer_catalog.csv`](data/metadata/layer_catalog.csv) | csv | 10,027 bytes | `8f322322a6f03a0e2f2b4069c48f3852d0ec3eb3` |
| subtel-internet-use-by-age-2025 | [`data/subtel_longitudinal/subtel_internet_use_by_age_2025.csv`](data/subtel_longitudinal/subtel_internet_use_by_age_2025.csv) | csv | 825 bytes | `9120b757db810d3a25973eb50e620fb8d4440b34` |
| source-registry | [`data/source_registry.csv`](data/source_registry.csv) | csv | 4,460 bytes | `d756b0c86c9fc2d47f3ca069da66f16f832cc14a` |
| ookla-national-2026q3 | [`data/ookla/chile_2026q3_summary.csv`](data/ookla/chile_2026q3_summary.csv) | csv | 847 bytes | `987ddb3aa2d8059a7df3fbbdc558c15c8d6699d6` |
| ookla-communal-2026q3 | [`data/ookla/territorial/chile_2026q3_communes.csv`](data/ookla/territorial/chile_2026q3_communes.csv) | csv | 108,961 bytes | `c50506d32ec31903f17b08e80a794a5fda779c81` |
| commune-geometries | [`geo/chile_communes.geojson`](geo/chile_communes.geojson) | geojson | 8,692,983 bytes | `423a083fcebede497053237cf82b9bed9e77599f` |
| telecom-financials-2024-2026 | [`data/economics/telecom_financials_2024_2026.csv`](data/economics/telecom_financials_2024_2026.csv) | csv | 6,944 bytes | `4115830c8c9830efd4e15a71e3a11e72ab59c53f` |
| telecom-operator-market-traffic-2025-2026 | [`data/sector_strategy_2026/operator_market_traffic_bridge_2025_2026.csv`](data/sector_strategy_2026/operator_market_traffic_bridge_2025_2026.csv) | csv | 3,291 bytes | `e022fec5b42d8630de26ccc67b3b5d767afba16c` |
| telecom-resilience-quality-coquimbo-2026q3 | [`data/sector_strategy_2026/coquimbo_resilience_ookla_q3_2026.csv`](data/sector_strategy_2026/coquimbo_resilience_ookla_q3_2026.csv) | csv | 2,905 bytes | `2b026a04e062ab3c5c6f3bc5c526d46697fdf17f` |
| telecom-official-strategic-events-2026 | [`data/sector_strategy_2026/official_strategic_events_2026.csv`](data/sector_strategy_2026/official_strategic_events_2026.csv) | csv | 5,574 bytes | `1f3d73f15bc520d043ae8acb05b4685030608397` |
| subtel-sector-snapshot-2026q3 | [`data/subtel_sector_2026/sector_snapshot_2026q3.csv`](data/subtel_sector_2026/sector_snapshot_2026q3.csv) | csv | 4,528 bytes | `04b0136295f62d67a76eb500df48155aa02a69af` |
| subtel-sector-longitudinal | [`data/subtel_sector_series/sector_core_monthly_long.csv`](data/subtel_sector_series/sector_core_monthly_long.csv) | csv | 198,370 bytes | `c6e5f58c91050e9bc297bf1437f3f131079d3b21` |
| subtel-fixed-connections-commune-2026m09 | [`data/fixed_infrastructure_2026/commune_fixed_connections_2026_09.csv`](data/fixed_infrastructure_2026/commune_fixed_connections_2026_09.csv) | csv | 75,095 bytes | `d95c925c5437660fa9c140be109c3422fc68c237` |
| subtel-source-manifest-2026m09 | [`data/subtel_sector_series/source_manifest_2026_09.csv`](data/subtel_sector_series/source_manifest_2026_09.csv) | csv | 815 bytes | `63fd6c8a611a44f0dbdf8a0fc6f5dddf2b1974c0` |
| subtel-commune-alignment-2026m09 | [`data/fixed_infrastructure_2026/source_alignment_qa_2026_09.csv`](data/fixed_infrastructure_2026/source_alignment_qa_2026_09.csv) | csv | 3,192 bytes | `b08e07297acbeab7bdedb8fd398907a57cab9dad` |
| subtel-commune-source-mapping-2026m09 | [`data/fixed_infrastructure_2026/source_row_mapping_2026_09.csv`](data/fixed_infrastructure_2026/source_row_mapping_2026_09.csv) | csv | 82,860 bytes | `93a24424e9c1c43b8de9ed78425bc057f9c91502` |
| subtel-market-comparisons | [`data/subtel_sector_series/market_dynamics_comparisons_2024_2026.csv`](data/subtel_sector_series/market_dynamics_comparisons_2024_2026.csv) | csv | 24,162 bytes | `4668ec421456353e450f2d1ee07f85bce9c5d9a5` |

## Integrity

The repository QA compares the `bytes` and `git_blob_sha` of each declared resource against the current Git tree. Changes to a declared resource must update `datapackage.json` accordingly. Source and geographic scope for telecom financials are documented in [`data/economics/README.md`](data/economics/README.md).

Generated release metadata such as `data/metadata/release_manifest.csv` is not declared as a stable Data Package resource because it is rebuilt when repository documentation and scripts change.

The historical Zenodo DOI is an archived snapshot, not a DOI for this in-progress `main` branch.
