"""Regional traffic cars for the game (VW Golf II/IV/VI/VII, Passat, Tiguan,
Skoda Octavia, BMW X1/X6, Audi Q5/Q8, Mercedes saloon, Renault Clio, Opel Astra,
police Golf, two sports cars). Original shapes built from lofted sections.
Usage: blender -b --factory-startup -P blender/car_traffic.py [-- name ...]"""
import math, os, sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
import bpy
import zvkit as K
import car_lib as C
import car_assemble as A
from car_specs import SPECS

want = os.environ['CARS'].split(',') if os.environ.get('CARS') else list(SPECS)
for name in want:
    sp = SPECS[name]
    K.reset()
    levels = []
    mk = None
    for lod in range(3):
        body, geo = A.assemble(name, sp, lod)
        body.name = 'body'
        objs = [body]
        if lod == 0:
            objs += A.markers(sp, geo)
        levels.append(objs)
    for m in bpy.data.materials:
        m.use_backface_culling = False
    K.lods(levels)
    K.export('car_' + name, title=sp['title'], group='Vozila', status='estimated')


