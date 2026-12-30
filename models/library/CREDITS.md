# Živinice City, offline library

Each GLB contains its own geometry and textures. Keep this attribution file and the Rocketbox licence with copies of the models. Individual vehicle credits also travel in the GLB asset metadata.

## People

The player and 87 street actors use Microsoft Rocketbox models and motion clips. Copyright (c) 2020 Microsoft, [MIT licence](people/LICENSE-rocketbox.md). Source [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox). The game adapts the meshes, rigs, clothing, textures and animation. This export converts the runtime skeletons and motion to glTF skinning and local joint tracks.

## Materials and trees

The PBR scans come from [Poly Haven](https://polyhaven.com/license) and [ambientCG](https://docs.ambientcg.com/license/), CC0 1.0. The project created the foliage geometry, leaf sprays and procedural bark details, using additional scans from [tree_small_02](https://polyhaven.com/a/tree_small_02). The GLBs use the highest detail mesh in the kit and embedded material maps. Wind, lighting, custom shaders and traffic behaviour belong to the engine.

## Vehicles

The filenames use car_ followed by the key from the table. This library assembles the wheels at the axle markers. The credits below come from the project's source inventory.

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
