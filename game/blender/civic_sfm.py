from pathlib import Path
import pycolmap as pc
import sys
key=sys.argv[1]
folder=Path("frames")/key
db=key+".db"
out=Path(key);out.mkdir(exist_ok=True)
if not Path(db).exists():
    pc.extract_features(db,folder,camera_mode=pc.CameraMode.SINGLE,
        reader_options=pc.ImageReaderOptions(camera_model="SIMPLE_RADIAL"),
        extraction_options=pc.FeatureExtractionOptions(max_image_size=2000,num_threads=10),device=pc.Device.cpu)
    pc.match_sequential(db,matching_options=pc.FeatureMatchingOptions(num_threads=12),
        pairing_options=pc.SequentialPairingOptions(overlap=7),device=pc.Device.cpu)
maps=pc.incremental_mapping(db,folder,out,options=pc.IncrementalPipelineOptions(num_threads=12,min_model_size=6))
for idx,m in maps.items():
    print(idx,m.summary())
