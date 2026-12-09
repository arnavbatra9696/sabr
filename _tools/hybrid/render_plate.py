# Renders a Cycles "plate" of analog's fixed deck for one camera view, to sit under the live three.js parts.
# blender -b --factory-startup --python render_plate.py -- <deck.glb> <scene.json> <hdr> <out_dir> <view> [samples] [width]
#   deck.glb   : exported from the page. S_* = static (rendered), C_* = live parts (shadow casters, invisible to camera)
#   scene.json : camera per view, light levels, env, floor height (from deck3d.js)
# three.js (x, y, z) is Blender (x, -z, y); the glTF importer does that turn itself.
import bpy, sys, json, math, os
from mathutils import Vector

a = sys.argv[sys.argv.index('--') + 1:]
glb, desc_p, hdr, out, view = a[:5]
samples = int(a[5]) if len(a) > 5 else 512
width = int(a[6]) if len(a) > 6 else 2560
D = json.load(open(desc_p))
V = D['views'][view]; L = V['lite']
bl = lambda p: Vector((p[0], -p[2], p[1]))

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=glb)

# ---- render settings
sc.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
for dev in ('OPTIX', 'CUDA'):
    try:
        prefs.compute_device_type = dev; prefs.get_devices()
        if any(d.type == dev for d in prefs.devices):
            for d in prefs.devices: d.use = d.type == dev
            sc.cycles.device = 'GPU'; print('device', dev); break
    except Exception: pass
sc.cycles.samples = samples
sc.cycles.use_adaptive_sampling = True
sc.cycles.use_denoising = True
sc.cycles.denoiser = 'OPTIX' if sc.cycles.device == 'GPU' else 'OPENIMAGEDENOISE'
sc.cycles.denoising_prefilter = 'ACCURATE'
sc.cycles.max_bounces = 10; sc.cycles.glossy_bounces = 6; sc.cycles.transparent_max_bounces = 16
sc.render.film_transparent = True
sc.render.resolution_x = width; sc.render.resolution_y = round(width / D['aspect']); sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = 'WEBP'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.image_settings.quality = 90
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'None'
sc.view_settings.exposure = math.log2(L['exp'] * .92)  # Blender's AgX lands a touch brighter than three's

# ---- live parts: cast shadows and show in reflections, never seen directly
for o in sc.objects:
    if o.name.startswith('C_'): o.visible_camera = False

# ---- bump maps glTF cannot carry (sent alongside as PNGs; the material's extras say which and how)
base = os.path.dirname(glb)
for m in bpy.data.materials:
    f = m.get('bump')
    if not f or not m.use_nodes: continue
    nt = m.node_tree; bsdf = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if not bsdf: continue
    uv = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.vector_type = 'POINT'
    rep = list(m.get('rep', [1, 1])); off = list(m.get('off', [0, 0]))
    mp.inputs['Scale'].default_value = (rep[0], -rep[1], 1); mp.inputs['Location'].default_value = (off[0], rep[1] + off[1], 0)
    tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = bpy.data.images.load(os.path.join(base, f)); tx.image.colorspace_settings.name = 'Non-Color'
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = min(1, .7 * float(m.get('bumpScale', .1))); bp.inputs['Distance'].default_value = .02
    nt.links.new(uv.outputs['UV'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], tx.inputs['Vector'])
    nt.links.new(tx.outputs['Color'], bp.inputs['Height'])
    if bsdf.inputs['Normal'].is_linked: nt.links.new(bsdf.inputs['Normal'].links[0].from_socket, bp.inputs['Normal'])
    nt.links.new(bp.outputs['Normal'], bsdf.inputs['Normal'])

# ---- the studio: the same HDRI, turned the same way, at the same level as the page
w = bpy.data.worlds.new('studio'); sc.world = w; w.use_nodes = True; nt = w.node_tree; nt.nodes.clear()
tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, -1, 1)
mp.inputs['Rotation'].default_value = (0, 0, D['HDR_ROT'] - math.pi)
env = nt.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(hdr)
bg = nt.nodes.new('ShaderNodeBackground'); bg.inputs['Strength'].default_value = L['env'] * D['ENVK']
wo = nt.nodes.new('ShaderNodeOutputWorld')
nt.links.new(tc.outputs['Generated'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], env.inputs['Vector'])
nt.links.new(env.outputs['Color'], bg.inputs['Color']); nt.links.new(bg.outputs['Background'], wo.inputs['Surface'])
# the camera sees transparency, so the world never shows; it only lights

# the two softboxes the page adds to the HDRI, pushed far out so they act like part of the environment
for i, p in enumerate(D['panels']):
    k = 20
    bpy.ops.mesh.primitive_plane_add(size=1, location=bl(p['pos']) * k); o = bpy.context.object; o.name = 'panel%d' % i
    o.scale = (p['w'] * k, p['h'] * k, 1)
    o.rotation_euler = (-o.location).to_track_quat('Z', 'Y').to_euler()
    mt = bpy.data.materials.new('panel%d' % i); mt.use_nodes = True; n2 = mt.node_tree; n2.nodes.clear()
    em = n2.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (*p['col'], 1)
    em.inputs['Strength'].default_value = p['i'] * .6 * L['env'] * D['ENVK']
    oo = n2.nodes.new('ShaderNodeOutputMaterial'); n2.links.new(em.outputs[0], oo.inputs['Surface'])
    o.data.materials.append(mt); o.visible_camera = False; o.visible_shadow = False

def sun(name, pos, color, strength, angle):
    d = bpy.data.lights.new(name, 'SUN'); d.energy = strength; d.color = color; d.angle = math.radians(angle)
    o = bpy.data.objects.new(name, d); sc.collection.objects.link(o)
    o.rotation_euler = bl(pos).to_track_quat('Z', 'Y').to_euler()   # a sun shines down its -Z, so +Z points back at where the light is
sun('key', [L['kx'], L['ky'], L['kz']], D['key']['color'], L['key'], 2.5)
sun('fill', D['fill']['pos'], D['fill']['color'], L['fill'], 8)
sun('rim', D['rim']['pos'], D['rim']['color'], D['rim']['i'], 4)

# ---- the floor: catches shadow and occlusion only, a dark sweep for what it bounces back up
bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 0, D['FLOOR'])); fl = bpy.context.object; fl.name = 'floor'; fl.is_shadow_catcher = True
fm = bpy.data.materials.new('floor'); fm.use_nodes = True; fm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.02, .019, .018, 1)
fm.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .8; fl.data.materials.append(fm)

# ---- camera, exactly the page's
cd = bpy.data.cameras.new('cam'); cd.sensor_fit = 'VERTICAL'; cd.angle_y = math.radians(V['fov']); cd.clip_start = .1; cd.clip_end = 400
co = bpy.data.objects.new('cam', cd); sc.collection.objects.link(co); co.location = bl(V['pos'])
co.rotation_euler = (bl(V['pos']) - bl(V['look'])).to_track_quat('Z', 'Y').to_euler(); sc.camera = co

sc.render.filepath = os.path.join(out, '%s_%s.webp' % (view, D.get('finish', 'black')))
import time; t = time.time(); bpy.ops.render.render(write_still=True)
print('rendered', sc.render.filepath, sc.render.resolution_x, sc.render.resolution_y, '%.1f s' % (time.time() - t))
