"""Blender starter pipeline for The Learning Trail.

Run with Blender desktop:
  blender --background --python tools/local-blender/scripts/build_learning_trail.py
"""
from pathlib import Path
import bpy
from mathutils import Vector

BASE = Path(__file__).resolve().parent.parent
ASSET = BASE / "assets" / "learning_trail.glb"
OUTPUT = BASE / "output"
OUTPUT.mkdir(parents=True, exist_ok=True)

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

if ASSET.is_file():
    bpy.ops.import_scene.gltf(filepath=str(ASSET))
else:
    print(f"Missing GLB asset: {ASSET}")
    print("Place the exported GLB at the path above, then rerun this script.")

scene = bpy.context.scene
scene.render.engine = "BLENDER_EEVEE_NEXT"
scene.render.resolution_x = 1280
scene.render.resolution_y = 720
scene.render.resolution_percentage = 100
scene.render.fps = 30
scene.render.image_settings.file_format = "PNG"
scene.view_settings.view_transform = "AgX"

collection_name = "The Learning Trail | Imported World"
world_collection = bpy.data.collections.get(collection_name)
if world_collection is None:
    world_collection = bpy.data.collections.new(collection_name)
    scene.collection.children.link(world_collection)

for obj in list(scene.objects):
    for collection in list(obj.users_collection):
        collection.objects.unlink(obj)
    if obj.name not in world_collection.objects:
        world_collection.objects.link(obj)

if scene.world is None:
    scene.world = bpy.data.worlds.new("World")
scene.world.color = (0.035, 0.045, 0.065)

if scene.camera is None:
    bpy.ops.object.camera_add(location=(18, -24, 16))
    camera = bpy.context.object
    camera.name = "CAM_LocalBlender_Review"
    direction = Vector((0, 0, 1)) - camera.location
    camera.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.camera = camera

blend_path = OUTPUT / "learning_trail.blend"
review_path = OUTPUT / "learning_trail_review.glb"
bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))
bpy.ops.export_scene.gltf(filepath=str(review_path), export_format="GLB")
print(f"Saved Blender project: {blend_path}")
print(f"Exported review GLB: {review_path}")
