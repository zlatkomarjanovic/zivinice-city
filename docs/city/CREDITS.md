# Živinice 3D | Third-party assets added during the visual overhaul

Scanned texture sets are recorded with their source and licence in `pbr-sources.json` and `../Assets/PBR/index.json`. Record every other downloaded model, texture, HDRI or data file here under the workstream that added it: name, source URL, author, licence, and where it is used.

## materials

All scans are CC0 1.0, from [Poly Haven](https://polyhaven.com/license) and [ambientCG](https://docs.ambientcg.com/license/), downloaded by `node pbr-fetch.mjs` (sources in `pbr-sources.json` and `engine/materials/scans.json`). Both sites publish everything under CC0; their licence pages were read at download, the date is in the index of the scans. The set marked as own work was made for this project with a script. Named materials made of these scans are in `engine/materials/library.json`.

Sets of the classic renderer (`../Assets/PBR`), 36:

| Key | Source | Tile size (m) |
| --- | --- | --- |
| asphalt_worn | [asphalt_04](https://polyhaven.com/a/asphalt_04), Poly Haven | 4.04 |
| asphalt_fresh | [clean_asphalt](https://polyhaven.com/a/clean_asphalt), Poly Haven | 2.1 |
| asphalt_patched | [Asphalt019](https://ambientcg.com/a/Asphalt019), ambientCG | 3 |
| concrete | [Concrete046](https://ambientcg.com/a/Concrete046), ambientCG | 2.4 |
| concrete_weathered | [dirty_concrete](https://polyhaven.com/a/dirty_concrete), Poly Haven | 3 |
| concrete_blocks | [ribbed_block_wall](https://polyhaven.com/a/ribbed_block_wall), Poly Haven | 1.9 |
| paver_grey | [concrete_pavement_02](https://polyhaven.com/a/concrete_pavement_02), Poly Haven | 1.8 |
| curb_concrete | [rough_concrete](https://polyhaven.com/a/rough_concrete), Poly Haven | 1.23 |
| tile_porcelain | [Tiles107](https://ambientcg.com/a/Tiles107), ambientCG | 4.8 |
| roof_tile_red | [RoofingTiles012B](https://ambientcg.com/a/RoofingTiles012B), ambientCG | 2.9 |
| roof_tile_aged | [roof_tiles_14](https://polyhaven.com/a/roof_tiles_14), Poly Haven | 1.5 |
| roof_metal_seam | [box_profile_metal_sheet](https://polyhaven.com/a/box_profile_metal_sheet), Poly Haven | 2 |
| plaster_white | [painted_plaster_wall](https://polyhaven.com/a/painted_plaster_wall), Poly Haven | 2 |
| plaster_painted | [PaintedPlaster017](https://ambientcg.com/a/PaintedPlaster017), ambientCG | 3 |
| plaster_weathered | [worn_plaster_wall](https://polyhaven.com/a/worn_plaster_wall), Poly Haven | 1.8 |
| facade_insulation | [white_stucco](https://polyhaven.com/a/white_stucco), Poly Haven | 2 |
| brick_red | [red_brick_03](https://polyhaven.com/a/red_brick_03), Poly Haven | 1 |
| brick_hollow | own work, `engine/cook/clay-block.py` | 2.03 |
| metal_galvanized | [Metal037](https://ambientcg.com/a/Metal037), ambientCG | 0.6 |
| metal_painted | [PaintedMetal012](https://ambientcg.com/a/PaintedMetal012), ambientCG | 1.5 |
| metal_rusty | [Rust007](https://ambientcg.com/a/Rust007), ambientCG | 1 |
| metal_corrugated | [corrugated_iron](https://polyhaven.com/a/corrugated_iron), Poly Haven | 1.12 |
| wood_painted | [white_planks_clean](https://polyhaven.com/a/white_planks_clean), Poly Haven | 1.8 |
| wood_natural | [oak_veneer_01](https://polyhaven.com/a/oak_veneer_01), Poly Haven | 1.83 |
| wood_planks | [wooden_planks](https://polyhaven.com/a/wooden_planks), Poly Haven | 2 |
| gravel | [gravel_floor_02](https://polyhaven.com/a/gravel_floor_02), Poly Haven | 2 |
| earth | [Ground103](https://ambientcg.com/a/Ground103), ambientCG | 2 |
| mud | [brown_mud](https://polyhaven.com/a/brown_mud), Poly Haven | 1.3 |
| grass_lawn | [leafy_grass](https://polyhaven.com/a/leafy_grass), Poly Haven | 2 |
| soil_field | [farm_soil](https://polyhaven.com/a/farm_soil), Poly Haven | 2 |
| river_stones | [ganges_river_pebbles](https://polyhaven.com/a/ganges_river_pebbles), Poly Haven | 2.16 |
| bark_oak | [bark_brown_01](https://polyhaven.com/a/bark_brown_01), Poly Haven | 1 |
| tree leaves and one bark (blender/tree_sprays.py, tree_bark.py) | [tree_small_02](https://polyhaven.com/a/tree_small_02), Poly Haven | |
| bark_birch | [Bark009](https://ambientcg.com/a/Bark009), ambientCG | 1.2 |
| bark_pine | [pine_bark](https://polyhaven.com/a/pine_bark), Poly Haven | 2 |
| leaf_litter | [leaves_forest_ground](https://polyhaven.com/a/leaves_forest_ground), Poly Haven | 1.26 |
| fabric_awning | [Fabric062](https://ambientcg.com/a/Fabric062), ambientCG | 0.4 |

Scans of the material library (`../Assets/PBR/scans`), 131:

| Scan | Source | Tile size (m) |
| --- | --- | --- |
| asphalt_new | [Asphalt033](https://ambientcg.com/a/Asphalt033), ambientCG | 2.5 |
| asphalt_smooth | [clean_asphalt](https://polyhaven.com/a/clean_asphalt), Poly Haven | 2.1 |
| asphalt_worn | [asphalt_04](https://polyhaven.com/a/asphalt_04), Poly Haven | 4.04 |
| asphalt_bleached | [asphalt_06](https://polyhaven.com/a/asphalt_06), Poly Haven | 3 |
| asphalt_open | [Asphalt015](https://ambientcg.com/a/Asphalt015), ambientCG | 1.6 |
| asphalt_stained | [Asphalt022](https://ambientcg.com/a/Asphalt022), ambientCG | 1.85 |
| asphalt_cracked | [Asphalt021](https://ambientcg.com/a/Asphalt021), ambientCG | 1.85 |
| asphalt_scaled | [Asphalt019](https://ambientcg.com/a/Asphalt019), ambientCG | 3 |
| concrete_smooth | [Concrete034](https://ambientcg.com/a/Concrete034), ambientCG | 1.1 |
| concrete_aggregate | [Concrete037](https://ambientcg.com/a/Concrete037), ambientCG | 1.2 |
| concrete_pitted | [Concrete040](https://ambientcg.com/a/Concrete040), ambientCG | 1.4 |
| concrete_cast | [Concrete046](https://ambientcg.com/a/Concrete046), ambientCG | 2.4 |
| concrete_board | [Concrete045](https://ambientcg.com/a/Concrete045), ambientCG | 2 |
| concrete_kerb | [granular_concrete](https://polyhaven.com/a/granular_concrete), Poly Haven | 2.4 |
| concrete_floor | [concrete_floor_worn_001](https://polyhaven.com/a/concrete_floor_worn_001), Poly Haven | 3 |
| concrete_wall | [concrete_wall_008](https://polyhaven.com/a/concrete_wall_008), Poly Haven | 2.71 |
| concrete_panel | [concrete_slab_wall](https://polyhaven.com/a/concrete_slab_wall), Poly Haven | 2.3 |
| slab_large | [large_square_pattern_01](https://polyhaven.com/a/large_square_pattern_01), Poly Haven | 3 |
| slab_small | [floor_pavement](https://polyhaven.com/a/floor_pavement), Poly Haven | 2 |
| paver_slab | [concrete_pavement_02](https://polyhaven.com/a/concrete_pavement_02), Poly Haven | 1.8 |
| paver_interlock | [PavingStones099](https://ambientcg.com/a/PavingStones099), ambientCG | 2 |
| paver_interlock_red | [PavingStones135](https://ambientcg.com/a/PavingStones135), ambientCG | 1.9 |
| paver_herringbone | [PavingStones114](https://ambientcg.com/a/PavingStones114), ambientCG | 1.6 |
| paver_clay | [PavingStones092](https://ambientcg.com/a/PavingStones092), ambientCG | 1.55 |
| cobble_large | [PavingStones115A](https://ambientcg.com/a/PavingStones115A), ambientCG | 1.8 |
| cobble_small | [PavingStones070](https://ambientcg.com/a/PavingStones070), ambientCG | 1.15 |
| paver_grass | [grass_concrete_pavement](https://polyhaven.com/a/grass_concrete_pavement), Poly Haven | 1.97 |
| granite_paving | [granite_tile_03](https://polyhaven.com/a/granite_tile_03), Poly Haven | 1.8 |
| tactile_paving | [TactilePaving006](https://ambientcg.com/a/TactilePaving006), ambientCG | 0.9 |
| terrazzo_grey | [Terrazzo005](https://ambientcg.com/a/Terrazzo005), ambientCG | 0.8 |
| plaster_fine | [white_stucco](https://polyhaven.com/a/white_stucco), Poly Haven | 2 |
| plaster_coarse | [white_stucco_02](https://polyhaven.com/a/white_stucco_02), Poly Haven | 1.8 |
| plaster_smooth | [Plaster001](https://ambientcg.com/a/Plaster001), ambientCG | 2 |
| plaster_trowel | [Plaster003](https://ambientcg.com/a/Plaster003), ambientCG | 2 |
| plaster_lime | [Plaster007](https://ambientcg.com/a/Plaster007), ambientCG | 3 |
| plaster_old | [painted_plaster_wall](https://polyhaven.com/a/painted_plaster_wall), Poly Haven | 2 |
| plaster_dirty | [plastered_wall_04](https://polyhaven.com/a/plastered_wall_04), Poly Haven | 3.2 |
| plaster_painted | [PaintedPlaster017](https://ambientcg.com/a/PaintedPlaster017), ambientCG | 3 |
| plaster_stained | [PaintedPlaster012](https://ambientcg.com/a/PaintedPlaster012), ambientCG | 3 |
| plaster_patched | [PaintedPlaster018](https://ambientcg.com/a/PaintedPlaster018), ambientCG | 2.5 |
| plaster_peeling | [white_rough_plaster](https://polyhaven.com/a/white_rough_plaster), Poly Haven | 1 |
| plaster_faded | [red_plaster_weathered](https://polyhaven.com/a/red_plaster_weathered), Poly Haven | 2 |
| plaster_brick | [red_brick_plaster_patch_02](https://polyhaven.com/a/red_brick_plaster_patch_02), Poly Haven | 1.5 |
| brick_red | [red_brick_03](https://polyhaven.com/a/red_brick_03), Poly Haven | 1 |
| brick_common | [Bricks101](https://ambientcg.com/a/Bricks101), ambientCG | 1.88 |
| brick_new | [Bricks051](https://ambientcg.com/a/Bricks051), ambientCG | 1.25 |
| brick_old | [Bricks090](https://ambientcg.com/a/Bricks090), ambientCG | 1.5 |
| brick_painted | [PaintedBricks004](https://ambientcg.com/a/PaintedBricks004), ambientCG | 1.55 |
| block_clay | own work, `engine/cook/clay-block.py` | 2.03 |
| stone_rubble | [Bricks075A](https://ambientcg.com/a/Bricks075A), ambientCG | 2 |
| stone_cladding | [stone_tile_wall](https://polyhaven.com/a/stone_tile_wall), Poly Haven | 2 |
| stone_travertine | [Travertine009](https://ambientcg.com/a/Travertine009), ambientCG | 1.2 |
| stone_marble | [Marble012](https://ambientcg.com/a/Marble012), ambientCG | 1.5 |
| stone_granite | [Granite001A](https://ambientcg.com/a/Granite001A), ambientCG | 0.8 |
| siding_board | [exterior_wall_cladding_03](https://polyhaven.com/a/exterior_wall_cladding_03), Poly Haven | 1.96 |
| tile_facade | [long_white_tiles](https://polyhaven.com/a/long_white_tiles), Poly Haven | 1.27 |
| tile_white | [Tiles107](https://ambientcg.com/a/Tiles107), ambientCG | 1 |
| tile_mosaic | [Tiles132A](https://ambientcg.com/a/Tiles132A), ambientCG | 0.6 |
| ceiling_panel | [OfficeCeiling001](https://ambientcg.com/a/OfficeCeiling001), ambientCG | 3.85 |
| roof_clay_new | [RoofingTiles012A](https://ambientcg.com/a/RoofingTiles012A), ambientCG | 2.9 |
| roof_clay_old | [RoofingTiles012B](https://ambientcg.com/a/RoofingTiles012B), ambientCG | 2.9 |
| roof_flat_new | [RoofingTiles014A](https://ambientcg.com/a/RoofingTiles014A), ambientCG | 2.9 |
| roof_flat_old | [RoofingTiles014B](https://ambientcg.com/a/RoofingTiles014B), ambientCG | 2.9 |
| roof_concrete | [RoofingTiles013A](https://ambientcg.com/a/RoofingTiles013A), ambientCG | 2.9 |
| roof_wave | [RoofingTiles006](https://ambientcg.com/a/RoofingTiles006), ambientCG | 3.2 |
| roof_wave_moss | [RoofingTiles007](https://ambientcg.com/a/RoofingTiles007), ambientCG | 3.2 |
| roof_barrel | [clay_roof_tiles_02](https://polyhaven.com/a/clay_roof_tiles_02), Poly Haven | 2.5 |
| roof_aged | [roof_tiles_14](https://polyhaven.com/a/roof_tiles_14), Poly Haven | 1.5 |
| roof_plain | [clay_roof_tiles_03](https://polyhaven.com/a/clay_roof_tiles_03), Poly Haven | 2.6 |
| bitumen | [bitumen](https://polyhaven.com/a/bitumen), Poly Haven | 20 |
| roof_gravel | [tarred_gravel](https://polyhaven.com/a/tarred_gravel), Poly Haven | 2.2 |
| sheet_corrugated | [corrugated_iron_02](https://polyhaven.com/a/corrugated_iron_02), Poly Haven | 2.7 |
| sheet_wave | [corrugated_iron](https://polyhaven.com/a/corrugated_iron), Poly Haven | 1.12 |
| sheet_worn | [worn_corrugated_iron](https://polyhaven.com/a/worn_corrugated_iron), Poly Haven | 1.8 |
| sheet_box | [box_profile_metal_sheet](https://polyhaven.com/a/box_profile_metal_sheet), Poly Haven | 2 |
| shutter | [painted_metal_shutter](https://polyhaven.com/a/painted_metal_shutter), Poly Haven | 2 |
| metal_paint | [PaintedMetal012](https://ambientcg.com/a/PaintedMetal012), ambientCG | 1.5 |
| metal_paint_chips | [PaintedMetal012](https://ambientcg.com/a/PaintedMetal012), ambientCG | 1.5 |
| metal_paint_rust | [PaintedMetal011](https://ambientcg.com/a/PaintedMetal011), ambientCG | 1.5 |
| metal_silver | [Metal011](https://ambientcg.com/a/Metal011), ambientCG | 1 |
| metal_aluminium | [Metal050A](https://ambientcg.com/a/Metal050A), ambientCG | 1 |
| metal_brushed | [Metal009](https://ambientcg.com/a/Metal009), ambientCG | 0.5 |
| metal_spangle | [Metal037](https://ambientcg.com/a/Metal037), ambientCG | 0.6 |
| metal_rusting | [Metal026](https://ambientcg.com/a/Metal026), ambientCG | 1 |
| metal_rust | [Rust007](https://ambientcg.com/a/Rust007), ambientCG | 1 |
| metal_copper | [Metal058C](https://ambientcg.com/a/Metal058C), ambientCG | 1 |
| metal_chequer | [DiamondPlate008C](https://ambientcg.com/a/DiamondPlate008C), ambientCG | 0.6 |
| wood_oak | [oak_veneer_01](https://polyhaven.com/a/oak_veneer_01), Poly Haven | 1.83 |
| wood_pine | [Wood092](https://ambientcg.com/a/Wood092), ambientCG | 0.8 |
| wood_walnut | [walnut_veneer](https://polyhaven.com/a/walnut_veneer), Poly Haven | 1.8 |
| wood_planks | [wooden_planks](https://polyhaven.com/a/wooden_planks), Poly Haven | 2 |
| wood_painted | [white_planks_clean](https://polyhaven.com/a/white_planks_clean), Poly Haven | 1.8 |
| wood_grey | [weathered_planks](https://polyhaven.com/a/weathered_planks), Poly Haven | 2 |
| wood_new_planks | [Planks021](https://ambientcg.com/a/Planks021), ambientCG | 1.4 |
| wood_black | [black_painted_planks](https://polyhaven.com/a/black_painted_planks), Poly Haven | 1.6 |
| wood_composite | [synthetic_wood](https://polyhaven.com/a/synthetic_wood), Poly Haven | 2 |
| wood_parquet | [WoodFloor051](https://ambientcg.com/a/WoodFloor051), ambientCG | 1.8 |
| wood_herringbone | [WoodFloor034](https://ambientcg.com/a/WoodFloor034), ambientCG | 1.9 |
| bark_oak | [Bark012](https://ambientcg.com/a/Bark012), ambientCG | 1.2 |
| bark_pine | [pine_bark](https://polyhaven.com/a/pine_bark), Poly Haven | 2 |
| bark_spruce | [Bark014](https://ambientcg.com/a/Bark014), ambientCG | 1.2 |
| bark_linden | [tree_bark_03](https://polyhaven.com/a/tree_bark_03), Poly Haven | 1 |
| bark_plane | [Bark009](https://ambientcg.com/a/Bark009), ambientCG | 1.2 |
| bark_poplar | [Bark001](https://ambientcg.com/a/Bark001), ambientCG | 2 |
| grass_lawn | [Grass004](https://ambientcg.com/a/Grass004), ambientCG | 1.4 |
| grass_dense | [Grass001](https://ambientcg.com/a/Grass001), ambientCG | 1.4 |
| grass_meadow | [leafy_grass](https://polyhaven.com/a/leafy_grass), Poly Haven | 2 |
| grass_sparse | [Ground003](https://ambientcg.com/a/Ground003), ambientCG | 2 |
| moss | [Moss002](https://ambientcg.com/a/Moss002), ambientCG | 0.8 |
| soil_dark | [Ground048](https://ambientcg.com/a/Ground048), ambientCG | 1.4 |
| soil_field | [farm_soil](https://polyhaven.com/a/farm_soil), Poly Haven | 2 |
| soil_path | [Ground103](https://ambientcg.com/a/Ground103), ambientCG | 2 |
| soil_mud | [brown_mud](https://polyhaven.com/a/brown_mud), Poly Haven | 1.3 |
| sand | [Ground054](https://ambientcg.com/a/Ground054), ambientCG | 3.5 |
| gravel | [gravel_floor_02](https://polyhaven.com/a/gravel_floor_02), Poly Haven | 2 |
| gravel_mixed | [Gravel022](https://ambientcg.com/a/Gravel022), ambientCG | 1.5 |
| gravel_white | [Gravel023](https://ambientcg.com/a/Gravel023), ambientCG | 1.5 |
| river_stones | [ganges_river_pebbles](https://polyhaven.com/a/ganges_river_pebbles), Poly Haven | 2.16 |
| mulch | [WoodChips002](https://ambientcg.com/a/WoodChips002), ambientCG | 1.8 |
| leaves | [leaves_forest_ground](https://polyhaven.com/a/leaves_forest_ground), Poly Haven | 1.26 |
| leaves_dry | [ScatteredLeaves009](https://ambientcg.com/a/ScatteredLeaves009), ambientCG | 1.7 |
| rock | [Rock034](https://ambientcg.com/a/Rock034), ambientCG | 2.5 |
| rubber_tile | [rubber_tiles](https://polyhaven.com/a/rubber_tiles), Poly Haven | 2 |
| rubber_track | [rubberized_track](https://polyhaven.com/a/rubberized_track), Poly Haven | 2 |
| rubber_sheet | [Rubber004](https://ambientcg.com/a/Rubber004), ambientCG | 0.75 |
| plastic_grain | [Plastic010](https://ambientcg.com/a/Plastic010), ambientCG | 0.5 |
| plastic_smooth | [Plastic013A](https://ambientcg.com/a/Plastic013A), ambientCG | 0.5 |
| fabric_canvas | [book_pattern](https://polyhaven.com/a/book_pattern), Poly Haven | 0.3 |
| fabric_weave | [Fabric062](https://ambientcg.com/a/Fabric062), ambientCG | 0.4 |
| fabric_plain | [Fabric030](https://ambientcg.com/a/Fabric030), ambientCG | 0.5 |
| fabric_velvet | [velour_velvet](https://polyhaven.com/a/velour_velvet), Poly Haven | 0.284 |

## render

## nature

## houses

## roads

## centre

## m18

## church

## civic

## vehicles

Twenty-three cars, nineteen checked and fetched on 24 December 2026, four on 25 December 2026. The named authors publish them on Sketchfab under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). They were obtained without an account from the Objaverse mirror (https://huggingface.co/datasets/allenai/objaverse). The files as fetched are in ../Reference/Incoming/cars/src/. Author and licence come from the metadata of that mirror, the live pages were not opened again. Descriptions, part names and the other uploads of each author were checked for signs of a game rip and none was found. The authors of the Astra, the Superb and the Tiguan say little or nothing about how the model was made, so their origin rests on the licence they declared.

Common changes to every model: scaled to the maker's length, wheels separated, plates of the author replaced by the plates of the game, materials mapped to the shared paint, glass, trim and lamp materials, shading baked, triangle count reduced, five levels of detail (`blender/car_open.py`, `prepare-cars.mjs`). Brand names and badges belong to their owners and only identify the car.

| Key | Car | Title at the source | Author | Source | Licence | Further changes |
| --- | --- | --- | --- | --- | --- | --- |
| golf2 | VW Golf II | "Golf 2" | 3DDomino | https://sketchfab.com/3d-models/741b0ed8639447fc8fa875a805b71bd9 | CC BY 4.0 | cabin added, head lamps set as lamps, right rear lamp coloured like the left one |
| golf4 | VW Golf IV R32 | "Golf R32" | nickbroad | https://sketchfab.com/3d-models/8171332b39be45e896a7fdf3c3e66354 | CC BY 4.0 | plates removed, body raised 3 cm |
| tiguan | VW Tiguan II | "VW Tiguan 2021" | source5525 | https://sketchfab.com/3d-models/0a11d748fd8f4b3f9bc879aed8d6d208 | CC BY 4.0 | door joints backed |
| merc | Mercedes-Benz E (W212) | "Mercedes E Class W212" | better_peter | https://sketchfab.com/3d-models/119c5e10733142b197aa53b86f6aeb04 | CC BY 4.0 | none |
| q7 | Audi Q7 | "2015 Audi Q7" | razor24 | https://sketchfab.com/3d-models/65917c52e0b24f1289126128600ed7aa | CC BY 4.0 | none |
| duster | Dacia Duster | "2011 Dacia (Renault) Duster" | razor24 | https://sketchfab.com/3d-models/30bc2e09de66426bb67be72c95fa2476 | CC BY 4.0 | none |
| van | Fiat Ducato | "2014 Fiat Ducato" | razor24 | https://sketchfab.com/3d-models/8a651ad182414bb0a8b6c6d8d5bd7c01 | CC BY 4.0 | none |
| tucson | Hyundai Tucson | "2015 Hyundai Tucson" | razor24 | https://sketchfab.com/3d-models/7674a3bd168a451daf73fc0a33d39589 | CC BY 4.0 | none |
| e34 | BMW 5 (E34) | "(Low-poly) BMW E34 (free download)" | KrStolorz | https://sketchfab.com/3d-models/1baa016f2c814cd7ace8ea86a927fa4a | CC BY 4.0 | plates and a stray ball removed |
| e46 | BMW M3 (E46) | "BMW M3 E46" | marciomeireles | https://sketchfab.com/3d-models/f1b00ff37d504629b10031da32bc7497 | CC BY 4.0 | also the first car of the player: doors hung on hinges, door lining added, calipers separated from the wheel |
| bmw4 | BMW 4 (F32) | "BMW 4" | AbgAsyraaf | https://sketchfab.com/3d-models/e2b5c8cdee764e1cadca5a7d6b1f4126 | CC BY 4.0 | cabin added |
| a3 | Audi A3 Limousine | "Audi A3 Sedan" | AbgAsyraaf | https://sketchfab.com/3d-models/b72119aee10248a48207b7d33a2a3005 | CC BY 4.0 | cabin added |
| astra | Opel Astra GTC | "OPEL Astra GTC 2012" | comrade1280 | https://sketchfab.com/3d-models/d76ad5a0495443eda24a9052565ef9a8 | CC BY 4.0 | ground plane removed, lean of 1.5 degrees taken out |
| superb | Škoda Superb I | "skoda" | PusztaiAndras | https://sketchfab.com/3d-models/1dbb40ecd2334a0f8e93569385cb41c5 | CC BY 4.0 | front door panes added, backdrop and plates removed. In white with a blue band and a light bar it is also the patrol car |
| felicia | Škoda Felicia | "Skoda Felicia w/ Basic Interior (1998 Facelift)" | SimonStrikesBack | https://sketchfab.com/3d-models/1ff62fd01ecb4dd8bd01fd098b499c05 | CC BY 4.0 | badge pictures removed |
| zastava | Zastava 101 | "Zastava 101" | 3DDomino | https://sketchfab.com/3d-models/32c0f7ce412344568414f1e74353f9ac | CC BY 4.0 | cabin added |
| punto | Fiat Punto II | "Fiat  Punto mk2 - Low poly model" | DanielZhabotinsky | https://sketchfab.com/3d-models/f57b9138ff96450e8d359304b15fc3de | CC BY 4.0 | fetched 25 December 2026 |
| fiat126 | Fiat 126p | "Fiat 126p Maluch - free" | NETRUNNER_pl | https://sketchfab.com/3d-models/907fe3ed09694c71b6b0e8b001d25d8d | CC BY 4.0 | fetched 25 December 2026, one of the three cars of the source, badge and plates removed |
| jetta | VW Jetta II | "Volkswagen Jetta 2 Draft" | panmax | https://sketchfab.com/3d-models/02098624391c4d90b0511fc19292df08 | CC BY 4.0 | fetched 25 December 2026, workshop around the car removed |
| scania | Scania tegljač | "Scania truck" | PusztaiAndras | https://sketchfab.com/3d-models/59889032d0ad457c81d7e058c79eedf8 | CC BY 4.0 | fetched 25 December 2026, word mark removed, cab repainted, straightened |
| passat | VW Passat B5.5 | "Volkswagen Passat" | I3D99 | https://sketchfab.com/3d-models/480c0793f02b43d78b0d0c4a0eb6acb6 | CC BY 4.0 | plates removed |
| bus | Gradski autobus | "Generic Town Bus" | own.guest | https://sketchfab.com/3d-models/14fe03d792914d51b6c6250b393c44fd | CC BY 4.0 | lettering removed |
| truck | Kamion | "Light Box Truck - Low poly model" | DanielZhabotinsky | https://sketchfab.com/3d-models/cbc508a5ad424d79b2f2c8a3de7e1cd3 | CC BY 4.0 | none |

Hand made in this project and kept, because no free and faithful model of clear origin was found: Golf VI, Golf VII, BMW X1, X6 and M4, Audi Q5 and Q8, Škoda Octavia, Renault Clio, Ferrari 458 and Huracán. In the streets, in the car parks and at the car meet they no longer appear, a detailed car of the same class stands there. A Golf VII exists only under CC BY-SA (share alike) and was left out.

## people

- Player since 25 December 2026: body Male_Adult_20, head Police_Male_07 and motion clips of Microsoft Rocketbox, MIT, Copyright (c) 2020 Microsoft (source in the table below), clothes recoloured here.
- Earlier player and street cast (until 25 and 23 December 2026, kept only in the archive): meshes, skeleton, skin textures, eyes, hair and garments come from MakeHuman data (CC0 1.0, Data Collection AB, Joel Palmius, Jonas Hauquier, plus community packs by Margaret Toigo, Elvaerwyn, culturalibre, RehmanPolanski, aethelraed, mindfront, wdg), packaged in the npm packages `ara3d` and `ara3d-data` (assets licence file: node_modules/ara3d-data/assets/LICENSE.txt). Generated locally by `prepare-player.mjs`, no network at build time after the package install.
- Motion: idle, walk, slouch walk, run, jump, look around, talking with gestures and texting clips are retargeted CMU Graphics Lab Motion Capture Database data (cgspeed BVH conversion). "The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217." CMU permits use in products but not resale of the data in converted form.
- Street people since 24 December 2026:

| What | Source | Author | Licence | Downloaded |
| --- | --- | --- | --- | --- |
| 75 rigged adults and children (bodies, heads, clothes, textures, jaw and eyelid joints) | https://github.com/microsoft/Microsoft-Rocketbox, folder Assets/Avatars | Microsoft Corporation (Rocketbox Studios) | MIT, Copyright (c) 2020 Microsoft | 24 December 2026 |
| 65 baked motions from the motion clips of the same library, some mixed from two clips | the same, folder Assets/Animations | Microsoft Corporation (Rocketbox Studios) | MIT, Copyright (c) 2020 Microsoft | 24 December 2026 |
| Umbrellas, bags, phones, cups, trolley, arms on the trolley, words and plain badges on uniforms | made here, people-bags.js, people/motion.py, people/badges.py | this project | own work | |

  Changes: meshes reduced to about 8000, 2500 and 700 triangles, one skeleton of 37 joints, colours in one picture per person, some heads exchanged or turned grey, scarves of the library kept, foreign flags, names and English words on uniforms covered. The MIT text is in ../Assets/People/LICENSE-rocketbox.md.
- All cast members are invented characters. Nothing from Mixamo or any paid or sign-in source.

## interface

- Typeface Barlow Semi Condensed 300, 400 and 600, The Barlow Project Authors, https://github.com/jpt/barlow , SIL Open Font License 1.1, files from https://cdn.jsdelivr.net/npm/@fontsource/barlow-semi-condensed@5.2.6/ , fetched 2026-12-25. Changed: only the characters of the game are kept (subset). Inside hud.css, nothing is loaded from elsewhere.
- Symbols of the display, the weapon wheel and the round map: drawn here, own work. Map content: OpenStreetMap contributors, ODbL.

## raytrace

## sound

- Speech in ../Assets/Sound/voices/: synthetic voices, generated on 2026-12-25 with ElevenLabs (eleven_v4, language bs) on the owner's paid Creator plan, from lines written for this game. Voices of the public library: Adnan (FXFcxnjikw0naYO1PPrU); Ana - Authoritative, Informative (NfdaqpoTPn7nF7WBBRTv); Ana - Pleasant and warm (rmUck1qkzTjuEjdC6Cav); Ana SRB - Call center voice (eWKPI657Btpf4xbqX4x6); Anja - Engaging Narration, Audiobooks (VnqrcpsIQtSAwCasY5CP); Balkanika - Expressive Universal Slavic Narrator (VB7D8zswiztJjyl8LI3a); Boris - Deep, Calm and Narrative (ocaele7kOTNS1wQzhbSM); Bosanac - Informative (NVQoCdKIRfHxJajHNODB); Branimir - Professional Croatian Studio (WxQSzlR1UORgKEiMk1n4); Christian - Smooth and Laid-back (yphrIdMc2DLlL0Ux5uvG); Davor - Conversational, Casual (kpx2bGcCm6NK1UJ5jxMH); Dominik - Casual (5yVJCbHWDunWzfyT4PLW); Dylan - Profesional, Warm (F2kYsMGahtg8auErVXgY); Elena - Confident and articulate (iahPPG34ls0Mm3W0DBhh); Fran (TRnNlYQWHAJwo9K75wNE); Ida - Clear, Confident Serbian (d3l4f3HgkE3P6Fo91lYA); Ivan - Deep Serbian & Croatian (Balkan) (j96cp162VcYdsYfSp1nc); Ivan - Informative, Educational (vFQACl5nAIV0owAavYxE); Ivana - Calm, Slow & Friendly (JDYfAX20MbYfJGIjPTZz); Ivana - Energetic and spirited (jEKeTj7nqDtk1QSNwXkO); Jusuf Kazivač - Balkan Storyteller (mP6GNwIkel9neaN9zZIg); Karlo - Calm, Clear & Friendly (pTD8166KADi6ZFJ5FEXi); Lara - Positive, Formal (L1kQ6rz0P1bI4L5Av3Ow); Luka (FEuh1dGiuX8Don6bZygL); Luka - Pleasant and approachable (olecVpv03asgm9w2Vs6l); Maja - Engaging, Narrative (0jvpZ98RZwx5FBOSZAc3); Marko - Conversational, Detached (peXmQaCErbfrWCM5FqjH); Marko - Energetic and lively (ErUfHRm63bBA07FTUPZG); Martin - Conversational (CgDf4YS1Sotf0h6n2vtV); Matijasevic Boris - Confident (ORj2QX1ZOw3xbwFO9F41); Mihael - Croatian Radio TV host (jVBTQrP67HZEE22UqQGF); Mila - Pleasant and gentle (eqAqnItEUARzEkoDCTJ1); Milena - Female Balkan Premium (7IVTG9LKLYndnFiFDLU2); Mina - Warm Serbian Female Narrator (x4lhBlIH7mD1srlRoolT); Nikola , Balkan Pro (Serbian, Croatian) (DAGnQ7r9sMtV0Q44g1Mi); Nikola - Authoritative, Deep (Jz0tYizseI7Df4mfO9FY); Nina - Calm, Warm & Resonant (FXlzTee7Zx2caYKIAwBF); Sara - Sharp & Professional (4vkn1E85GfXGoH86xgU7); Semir - Calm Bosnian Narrator (XW0OMGihR3oFBaAg4Vmg); Slobodan - Persuasive, Narrative (adxhr4Ei7ASJ3Cz7fxwX); Tomislav - Calm, Clear and Narrative (O9XgmQnaZveORWl6mTHm); Vuk - Deep Serbian Documentary Narrator (GLN45KNb8awuFuikUQiQ); Zlata - Calm, Narrative and Relaxed (V5O4WAcdw7w3Ccfvma8Z).

- Clips in ../Assets/Sound/clips/ are cut, filtered and mixed from the free recordings below by `sound/clips.py`. The murmur clips (talk_few, talk_some, talk_many, market, school) are street recordings cut into pieces of 0.09 to 0.38 s, shuffled and laid over each other, so no sentence of a stranger is in the game. Everything not listed is computed in `sound-synth.js`. Notes: SOUND.md.
- 14801_17263: "market, Oprtalj, Croatia - small talks", Petra Kapš, recorded 2012-09-09, radio aporee through archive.org, https://archive.org/details/aporee_14801_17263 , Public Domain Mark 1.0, fetched 2026-12-24. Used for: talk_few, talk_many, talk_some.
- 16617_19306: "Suchy Las, road surrounding the landfill site - sparrow meeting", maciej janasik, recorded 2013-02-03, radio aporee through archive.org, https://archive.org/details/aporee_16617_19306 , Public Domain Mark 1.0, fetched 2026-12-24. Used for: sparrows.
- 19413_22544: "Đeram, Belgrade, Serbia - Deram Pijaca", Jüang Ren, recorded 2013-08-30, radio aporee through archive.org, https://archive.org/details/aporee_19413_22544 , Public Domain Mark 1.0, fetched 2026-12-24. Used for: market, talk_many.
- 19414_22545: "Kalenic Market, Belgrade, Serbia - kalenic pijaca", Jüang Ren, recorded 2013-08-30, radio aporee through archive.org, https://archive.org/details/aporee_19414_22545 , Public Domain Mark 1.0, fetched 2026-12-24. Used for: market, talk_many.
- 19749_22934: "Utena, Lithuania, urban crows chorus", alas23/sala, recorded 2013-09-25, radio aporee through archive.org, https://archive.org/details/aporee_19749_22934 , Public Domain Mark 1.0, fetched 2026-12-24. Used for: rooks.
- 23001_26714: "Schwäbisch Gmünd, Deutschland - Parking garage of a shopping center", uploader named on the page, recorded 2014-05-12, radio aporee through archive.org, https://archive.org/details/aporee_23001_26714 , Public Domain Mark 1.0, fetched 2026-12-24. Used for: garage.
- 26730_30835: "Tainan south gate 台南大南門 - Walking on the graveled path", uploader named on the page, recorded 2014-06-28, radio aporee through archive.org, https://archive.org/details/aporee_26730_30835 , Public Domain Mark 1.0, fetched 2026-12-24. Used for: step_gravel.
- 42157_48057: "Neustädter Str. 21, 33602 Bielefeld, Deutschland - schoolyard", DROR, recorded 2018-11-23, radio aporee through archive.org, https://archive.org/details/aporee_42157_48057 , Public Domain Mark 1.0, fetched 2026-12-24. Used for: school.
- 45854_52079: "Wawrzyniaka 59, 66-400 Gorzów Wielkopolski, Polska - SU42 train passing by", dymrec, recorded 2019-08-13, radio aporee through archive.org, https://archive.org/details/aporee_45854_52079 , Public Domain Mark 1.0, fetched 2026-12-24. Used for: train, trainhorn.
- 50743_84313: "Rue de Laeken, 1000 Bruxelles, Belgique -  Mésanges et moineaux - Tits and sparrows", Flavien Gillié, recorded 2026-05-21, radio aporee through archive.org, https://archive.org/details/aporee_50743_84313 , Public Domain Mark 1.0, fetched 2026-12-24. Used for: chirps, tits.
- 51783_62256: "Dekerta 2, Kraków, Poland - (834 AB) Night crickets only", Piotrek Zyla, recorded 2021-07-30, radio aporee through archive.org, https://archive.org/details/aporee_51783_62256 , Public Domain Mark 1.0, fetched 2026-12-24. Used for: crickets.
- 51783_73321: "Dekerta 2, Kraków, Poland - 1050 morning Blackbird song", Piotrek Zyla, recorded 2023-05-26, radio aporee through archive.org, https://archive.org/details/aporee_51783_73321 , Public Domain Mark 1.0, fetched 2026-12-24. Used for: blackbird.
- 51994_59368: "Mukinje, Plitvička Jezera, Croatia - I walk through the forest, footsteps in the snow, birds singing", Roberto Vodanović Čopor, recorded 2021-01-23, radio aporee through archive.org, https://archive.org/details/aporee_51994_59368 , Public Domain Mark 1.0, fetched 2026-12-24. Used for: step_snow.
- 54167_61923: "Park, Stary Sącz, Poland - (-194) Dog barking at night", Piotrek Zyla, recorded 2013-11-16, radio aporee through archive.org, https://archive.org/details/aporee_54167_61923 , Public Domain Mark 1.0, fetched 2026-12-24. Used for: dogs.
- 59544_68359: "Volavkova 1877/7, 162 00 Praha 6-Břevnov, Česko - Late afternoon with a singing blackbird", certik.ludek, recorded 2023-03-19, radio aporee through archive.org, https://archive.org/details/aporee_59544_68359 , Public Domain Mark 1.0, fetched 2026-12-24. Used for: blackbird.
- 60406_69378: "Colonel's House (west side), Kłodzko, Poland - 937 distant dog barking", Piotrek Zyla, recorded 2022-11-27, radio aporee through archive.org, https://archive.org/details/aporee_60406_69378 , Public Domain Mark 1.0, fetched 2026-12-24. Used for: dogs.
- 61209_70404: "Split, Croatia, promenade, evening", alas23/sala, recorded 2023-08-02, radio aporee through archive.org, https://archive.org/details/aporee_61209_70404 , Public Domain Mark 1.0, fetched 2026-12-24. Used for: talk_few, talk_many, talk_some.
- 63550_73143: "Hotel Berthelot, București, Rumunia - 989 car horn close", Piotrek Zyla, recorded 2023-05-04, radio aporee through archive.org, https://archive.org/details/aporee_63550_73143 , Public Domain Mark 1.0, fetched 2026-12-24. Used for: horn.
- 65097_75189: "Av. du Globe 40, 1190 Forest, Belgique - Schoolyard - Cour d'école", Flavien Gillié, recorded 2024-08-29, radio aporee through archive.org, https://archive.org/details/aporee_65097_75189 , Public Domain Mark 1.0, fetched 2026-12-24. Used for: school.
- 66902_77410: "Szwedzka 6 a, 61-285 Poznan, Poland - sorting cups", maciej janasik, recorded 2025-01-21, radio aporee through archive.org, https://archive.org/details/aporee_66902_77410 , Public Domain Mark 1.0, fetched 2026-12-24. Used for: cups.
- 69597_81024: "Saarbrücken, Saarland, Deutschland - crows", hannes strobl, recorded 2025-03-12, radio aporee through archive.org, https://archive.org/details/aporee_69597_81024 , Public Domain Mark 1.0, fetched 2026-12-24. Used for: crows.
- 72317_84452: "MZ "Baščaršija", Federacija Bosne i Hercegovine, Bosna i Hercegovina - Soundwalk trough Ferhadija Street in Sarajevo", sahacic.haris, recorded 2018-11-01, radio aporee through archive.org, https://archive.org/details/aporee_72317_84452 , Public Domain Mark 1.0, fetched 2026-12-24. Used for: talk_few, talk_many, talk_some.
- oga-sfx100v2: 100 CC0 SFX #2, rubberduck, https://opengameart.org/content/100-cc0-sfx-2 , CC0 1.0, fetched 2026-12-24. Used for: cups, doors, hits, step_stone, step_wet, step_wood.
- oga-steps: Different steps on wood, stone, leaves, gravel and mud, TinyWorlds, https://opengameart.org/content/different-steps-on-wood-stone-leaves-gravel-and-mud , CC0 1.0, fetched 2026-12-24. Used for: step_grass, step_stone, step_wood.
- oga-tire-squeal: Car tire squeal skid loop, audible-edge (Tom Haigh), submitted by qubodup, https://opengameart.org/content/car-tire-squeal-skid-loop , CC BY 3.0 (https://creativecommons.org/licenses/by/3.0/), changed: loop closed, level, fetched 2026-12-24. Used for: squeal.

## Night sky

- Yale Bright Star Catalogue, 5th Revised Edition (Preliminary Version), Dorrit Hoffleit and Wayne H. Warren Jr., 1991, http://tdc-www.harvard.edu/catalogs/bsc5.html , public domain, fetched 2026-12-25. 7080 stars down to magnitude 6.5, packed into sky-stars.js (position, brightness, colour). Used for: the stars at night. The original file is in ../Reference/Incoming/sky/bsc5/.

## Physics

- jolt-physics 1.1.2 (JoltPhysics.js, WebAssembly port of Jolt Physics), Jorrit Rouwe, https://github.com/jrouwe/JoltPhysics.js , MIT License, npm package fetched 2026-12-25, not changed. Used for: falling poles, torn off street furniture, pieces of broken houses and, as a trial, falling people. Switched off by default (jolt.js). The files are jolt-worker (glue code and jolt-world.js) and jolt-wasm in the store of the page. The licence text is in node_modules/jolt-physics/LICENSE and in the licences of the page.

## Smaller files

- meshoptimizer 1.3.0, Arseny Kapoulkine, https://github.com/zeux/meshoptimizer , MIT License, npm package fetched 2026-12-25, not changed. Used for: writing models with EXT_meshopt_compression, without loss (mesh-pack.mjs). The page reads them with the decoder of meshoptimizer 0.22 that comes with three.js 0.180 (examples/jsm/libs/meshopt_decoder.module.js, MIT License). Switched off by default (mesh-pack.js).

## Effects runtime

- Effekseer for WebGL 1.80.8, Effekseer Project (copyright 2011), https://github.com/effekseer/EffekseerForWebGL , the archive EffekseerForWebGL1.80.8.zip from https://github.com/effekseer/Effekseer/releases/tag/1808 , MIT License, fetched 2026-12-25, unchanged. Used for: explosions, fire, smoke, dust, glass, tyre smoke and water, only with ?fx=effekseer. The licence text travels in the same file as the program (../Assets/Effekseer/LICENSE). None of the sample effects or pictures of that archive are used: the effects (fx-effects.mjs) and their pictures (fx-make.mjs) are our own.

## Ways of the people

- recast-navigation 0.44.0 (recast-navigation-js, WebAssembly port with bindings, packages core and wasm), Isaac Mason, https://github.com/isaac-mason/recast-navigation-js , MIT License, npm package fetched 2026-12-25, not changed. It contains Recast and Detour, Copyright (c) 2009 Mikko Mononen, https://github.com/recastnavigation/recastnavigation , zlib License. Used for: ways off the walking lines, round houses and fences. Switched off by default (nav.js). The files are nav-worker (glue code and nav-core.js) and nav-recast in the store of the page. The ground itself is baked from the town of the game (nav-bake.mjs).
### Patrol livery
Visual references only. Uniformed vehicle lineup, white paint, door markings and roof lights from [Vlada TK](https://www.tk.gov.ba/clanak/mup-tkuprava-policije-svecana-prezentacija-nabavljenih-specijaliziranih-i-drugih-vozila) and [Federalna](https://www.federalna.ba/uprava-policije-mup-a-tk-dobila-22-nova-vozila-gvrpw). In-game Superb, stripe proportions and radar locations are illustrative. No source images redistributed.
Ćevabdžinica Bosna street reference [Živinice.ba](https://zivinice.ba/zanimljivosti/cevabdzinica-bosna-cuva-uspomenu-na-svog-osnivaca-2-83847.html). Story anchor on Alije is approximate. All mission characters and scenarios are fictional.
