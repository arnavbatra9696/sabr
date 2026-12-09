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
    if o.name.startswith(('C_', 'E_')): o.visible_camera = False   # E_: a key cap, out of the plate, its shadow kept
# control states (K_<ctl>_<i>_<n>) only appear in their own crop renders; D_<ctl>_* is the control at rest, in the plate
for o in sc.objects:
    if o.name.startswith('K_'): o.hide_render = True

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

# ---- control frames: each control with states (K_<ctl>_<i>_*) is rendered again in its own small crop, once per state,
#      with its rest copy (D_<ctl>_*) hidden; the crops are stitched into one strip per control, rows stacked in one atlas
import re, numpy as np
from bpy_extras.object_utils import world_to_camera_view
sc.render.use_persistent_data = True
groups = {}
for o in sc.objects:
    m = re.match(r'K_([a-z]+)_(\d+)_', o.name)
    if m: groups.setdefault(m.group(1), {}).setdefault(int(m.group(2)), []).append(o)
W, H = sc.render.resolution_x, sc.render.resolution_y
fin = D.get('finish', 'black'); meta = {'ctl': {}}; rows = []
for ctl, states in sorted(groups.items()):
    rest = [o for o in sc.objects if o.name.startswith(('D_%s_' % ctl, 'E_%s_' % ctl))]
    pts = [world_to_camera_view(sc, co, o.matrix_world @ Vector(c)) for st in states.values() for o in st for c in o.bound_box]
    x0, x1 = min(p.x for p in pts), max(p.x for p in pts); y0, y1 = min(p.y for p in pts), max(p.y for p in pts)
    pad = .55 * max(x1 - x0, (y1 - y0) * H / W)          # room for the shadow and the collar round it
    px0, px1 = max(0, math.floor((x0 - pad) * W)), min(W, math.ceil((x1 + pad) * W))
    py0, py1 = max(0, math.floor((y0 - pad * W / H) * H)), min(H, math.ceil((y1 + pad * W / H) * H))
    sc.render.use_border = True; sc.render.use_crop_to_border = True
    sc.render.border_min_x, sc.render.border_max_x = px0 / W, px1 / W; sc.render.border_min_y, sc.render.border_max_y = py0 / H, py1 / H
    for o in rest: o.hide_render = True
    frames = []
    for i in sorted(states):
        for o in states[i]: o.hide_render = False
        sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_depth = '8'
        f = os.path.join(out, 'tmp_%s_%d.png' % (ctl, i)); sc.render.filepath = f; bpy.ops.render.render(write_still=True)
        for o in states[i]: o.hide_render = True
        im = bpy.data.images.load(f); a_ = np.array(im.pixels[:], dtype=np.float32).reshape(im.size[1], im.size[0], 4); frames.append(a_); bpy.data.images.remove(im)
    for o in rest: o.hide_render = False
    h, w = frames[0].shape[:2]
    rows.append((ctl, np.concatenate(frames, axis=1), w, h, len(frames)))
    meta['ctl'][ctl] = {'x': px0, 'y': H - py1, 'w': w, 'h': h, 'n': len(frames)}   # y from the top, as the page counts
    print('control', ctl, len(frames), 'frames', w, 'x', h)
if rows:
    AW = max(r[1].shape[1] for r in rows); AH = sum(r[3] for r in rows)
    atlas = np.zeros((AH, AW, 4), dtype=np.float32); y = 0
    for ctl, strip, w, h, n in rows:   # Blender images run bottom-up: lay rows from the top of the page's view
        atlas[AH - y - h:AH - y, :strip.shape[1]] = strip; meta['ctl'][ctl]['ry'] = y; y += h
    name = 'ctl_%s_%s.webp' % (view, fin)
    im = bpy.data.images.new('atlas', AW, AH, alpha=True); im.pixels[:] = atlas.ravel()
    im.filepath_raw = os.path.join(out, name); im.file_format = 'WEBP'; im.save()
    meta.update({'atlas': name, 'AW': AW, 'AH': AH, 'W': W, 'H': H})
    json.dump(meta, open(os.path.join(out, 'ctl_%s_%s.json' % (view, fin)), 'w'))
    print('atlas', name, AW, AH)
