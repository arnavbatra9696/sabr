# Blender 4.0 headless: bake ambient occlusion for analog's deck onto two planes that match the three.js overlays.
# three.js (x,y,z) imports as Blender (x,-z,y). argv after "--": glb, out_dir, samples
import bpy, sys, os, time
argv = sys.argv[sys.argv.index("--")+1:]
glb, out, samples = argv[0], argv[1], int(argv[2])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=glb)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
# try a GPU, fall back to CPU
try:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI'):
        try:
            prefs.compute_device_type = kind; prefs.get_devices()
            devs = [d for d in prefs.devices if d.type == kind]
            if devs:
                for d in prefs.devices: d.use = d.type == kind
                sc.cycles.device = 'GPU'; print('device', kind, [d.name for d in devs]); break
        except Exception: pass
except Exception as e: print('gpu setup failed', e)
print('cycles device', sc.cycles.device)
sc.cycles.samples = samples
if not sc.world: sc.world = bpy.data.worlds.new('w')
def bake_plane(name, cx, cy, z, w, h, px, py, dist):
    bpy.ops.mesh.primitive_plane_add(size=1, location=(cx, cy, z))
    p = bpy.context.active_object; p.name = name; p.scale = (w, h, 1)
    bpy.ops.object.transform_apply(scale=True)
    img = bpy.data.images.new(name, px, py, alpha=False, float_buffer=False)
    mat = bpy.data.materials.new(name); mat.use_nodes = True
    n = mat.node_tree.nodes.new('ShaderNodeTexImage'); n.image = img
    mat.node_tree.nodes.active = n; p.data.materials.append(mat)
    sc.world.light_settings.distance = dist
    for o in bpy.context.selected_objects: o.select_set(False)
    p.select_set(True); bpy.context.view_layer.objects.active = p
    t = time.time()
    bpy.ops.object.bake(type='AO', margin=4)
    img.filepath_raw = os.path.join(out, name + '.png'); img.file_format = 'PNG'; img.save()
    print('baked', name, px, py, 'in', round(time.time()-t, 1), 's')
    p.hide_render = True; p.hide_set(True)
# plinth top: the decal plane (10 x 7.74, centred on the deck at x .2), a hair above the top face
bake_plane('ao_top', 0.2, 0.0, 0.0015, 10.0, 7.74, 2048, 1585, 0.7)
# floor: under the whole deck, the floor sits at y -.98
bake_plane('ao_floor', 0.2, 0.0, -1.359, 16.0, 14.0, 1024, 896, 2.0)
