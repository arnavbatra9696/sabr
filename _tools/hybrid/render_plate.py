# Renders a Cycles "plate" of analog's fixed deck for one camera view, to sit under the live three.js parts.
# blender -b --factory-startup --python render_plate.py -- <deck.glb> <scene.json> <hdr> <out_dir> <view> [samples] [width]
#   deck.glb   : exported from the page (see export-page.js for the S_, C_, D_, E_ and K_ prefixes)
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
    bx = dict(x.split(':') for x in os.environ.get('BUMPX', '').split(',') if x)   # file:mult, a deeper relief for one map (the white plinth's grain)
    if f in bx: bp.inputs['Distance'].default_value = .02 * float(bx[f]); bp.inputs['Strength'].default_value = 1
    # PLINTH=<file>:metal|plastic, a finish study for the white plinth (the material carrying that bump map)
    pv = os.environ.get('PLINTH', '').split(':')   # file:metal|plastic[:r,g,b linear base colour]
    if len(pv) >= 2 and f == pv[0]:
        I = bsdf.inputs; I['Base Color'].default_value = (*[float(x) for x in pv[2].split(',')], 1) if len(pv) > 2 else (.56, .55, .52, 1)   # default: a step darker than the old white
        if pv[1] == 'metal':     # satin metallic paint: soft broad sheen, a fine flake that catches the light
            I['Metallic'].default_value = .45; I['Roughness'].default_value = .42; I['Coat Weight'].default_value = .3; I['Coat Roughness'].default_value = .22
            bp.inputs['Strength'].default_value = .5; bp.inputs['Distance'].default_value = .009
        else:                        # hard moulded plastic: smooth, a clear soft highlight, a faint mould grain
            I['Metallic'].default_value = 0; I['Roughness'].default_value = .3; I['Coat Weight'].default_value = 0
            bp.inputs['Strength'].default_value = .25; bp.inputs['Distance'].default_value = .01
    nt.links.new(uv.outputs['UV'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], tx.inputs['Vector'])
    nt.links.new(tx.outputs['Color'], bp.inputs['Height'])
    if bsdf.inputs['Normal'].is_linked: nt.links.new(bsdf.inputs['Normal'].links[0].from_socket, bp.inputs['Normal'])
    nt.links.new(bp.outputs['Normal'], bsdf.inputs['Normal'])
    if len(pv) >= 2 and f == pv[0] and pv[1] == 'metal':   # the paint's metallic flake, over the grain
        nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 2600; nz.inputs['Detail'].default_value = 0
        fb = nt.nodes.new('ShaderNodeBump'); fb.inputs['Strength'].default_value = .26; fb.inputs['Distance'].default_value = .0028
        nt.links.new(nz.outputs['Fac'], fb.inputs['Height']); nt.links.new(bp.outputs['Normal'], fb.inputs['Normal']); nt.links.new(fb.outputs['Normal'], bsdf.inputs['Normal'])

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
import time; t = time.time()
ONLY = os.environ.get('CTL_ONLY')   # a quick look at one control's frames: skips the plate
if not ONLY: bpy.ops.render.render(write_still=True)
bpy.context.view_layer.update()   # object matrices are current even when the plate render was skipped
print('rendered', sc.render.filepath, sc.render.resolution_x, sc.render.resolution_y, '%.1f s' % (time.time() - t))

# ---- the tonearm's bright metal: satin, not mirror (p188). Polished, Cycles shows the thin tube mirroring the black plinth
#      under it, near black; the page's arm reads satin silver, and the two must match when it hands over
ARM_ROUGH = float(D.get('armRough', .55))
for o in sc.objects:
    if o.name.startswith('K_arm_'):
        for s in o.material_slots:
            b = s.material and s.material.node_tree and next((n for n in s.material.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
            if b and b.inputs['Metallic'].default_value > .9 and b.inputs['Roughness'].default_value < .4: b.inputs['Roughness'].default_value = ARM_ROUGH

# ---- control frames (p188): every control or cluster with states (K_<ctl>_<i>_*) is rendered again in its own crop, once
#      per state, plus once without it (its background). A frame's alpha is where it differs from that background, so frames
#      paint only the part and what it does to its surroundings (shadow, glow), and overlapping frames never fight.
#      Its rest copy (D_<ctl>_*, E_<ctl>_*) is hidden in the state renders. The record (ctlBg) is on the platter in every
#      other control's renders, as the page shows it there. Lights listed per state (the lamp) are switched on with it.
import re, numpy as np
from bpy_extras.object_utils import world_to_camera_view
sc.render.use_persistent_data = False   # p188: with every state loaded, keeping the scene on the 4 GB GPU between crops runs it out of memory
groups = {}
for o in sc.objects:
    m = re.match(r'K_([A-Za-z]+)_(\d+)_', o.name)
    if m: groups.setdefault(m.group(1), {}).setdefault(int(m.group(2)), []).append(o)
W, H = sc.render.resolution_x, sc.render.resolution_y
fin = D.get('finish', 'black'); meta = {'ctl': {}}; rows = []
CM = D.get('ctl', {}); BG = D.get('ctlBg', []); LIGHTS = D.get('ctlLights', {})
def lamp(spec):
    d = bpy.data.lights.new('ctl_light', 'POINT'); d.energy = spec['w']; d.color = spec['col'][:3]; d.shadow_soft_size = spec['r']
    o = bpy.data.objects.new('ctl_light', d); sc.collection.objects.link(o); o.location = bl(spec['pos']); return o
def shot(tag):
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_depth = '16'; sc.render.image_settings.color_mode = 'RGBA'
    f = os.path.join(out, 'tmp_%s.png' % tag); sc.render.filepath = f; bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(f); a_ = np.array(im.pixels[:], dtype=np.float32).reshape(im.size[1], im.size[0], 4); bpy.data.images.remove(im); os.remove(f); return a_
def grow(m, r):   # max filter, then a box blur of the same radius: a soft edge just outside every changed pixel
    g = m.copy()
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1): g = np.maximum(g, np.roll(np.roll(m, dy, 0), dx, 1))
    k = np.zeros_like(g)
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1): k += np.roll(np.roll(g, dy, 0), dx, 1)
    return k / (2 * r + 1) ** 2
def box(a_, r=2):
    k = np.zeros_like(a_)
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1): k += np.roll(np.roll(a_, dy, 0), dx, 1)
    return k / (2 * r + 1) ** 2
for ctl, states in sorted(groups.items()):
    if ONLY and ctl != ONLY: continue
    if os.environ.get('CTLS') and ctl not in os.environ['CTLS'].split(','): continue   # only these controls' frames
    rest = [o for o in sc.objects if o.name.startswith(('D_%s_' % ctl, 'E_%s_' % ctl))]
    bgk = [o for b in BG if b != ctl for o in groups.get(b, {}).get(0, [])]
    pts = [world_to_camera_view(sc, co, o.matrix_world @ Vector(c)) for st in states.values() for o in st for c in o.bound_box]
    x0, x1 = min(p.x for p in pts), max(p.x for p in pts); y0, y1 = min(p.y for p in pts), max(p.y for p in pts)
    pad = CM.get(ctl, {}).get('pad', .55) * max(x1 - x0, (y1 - y0) * H / W)
    px0, px1 = max(0, math.floor((x0 - pad) * W)), min(W, math.ceil((x1 + pad) * W))
    py0, py1 = max(0, math.floor((y0 - pad * W / H) * H)), min(H, math.ceil((y1 + pad * W / H) * H))
    sc.render.use_border = True; sc.render.use_crop_to_border = True
    sc.render.border_min_x, sc.render.border_max_x = px0 / W, px1 / W; sc.render.border_min_y, sc.render.border_max_y = py0 / H, py1 / H
    for o in bgk: o.hide_render = False
    t0 = time.time(); bgi = shot(ctl + '_bg')
    hh, ww = bgi.shape[:2]; ey = np.clip(np.minimum(np.arange(hh), hh - 1 - np.arange(hh)) / 10, 0, 1); ex = np.clip(np.minimum(np.arange(ww), ww - 1 - np.arange(ww)) / 10, 0, 1)
    edge = ey[:, None] * ex[None, :]
    for o in rest: o.hide_render = True
    frames = []
    for i in sorted(states):
        for o in states[i]: o.hide_render = False
        ls = [lamp(s) for s in LIGHTS.get(ctl, {}).get(str(i), [])]
        f = shot('%s_%d' % (ctl, i))
        for o in states[i]: o.hide_render = True
        for o in ls: bpy.data.objects.remove(o)
        pm = lambda a_: np.concatenate([a_[..., :3] * a_[..., 3:], a_[..., 3:]], -1)
        # the two renders differ a little everywhere by their denoised noise: smooth both before comparing, then fade the
        # alpha out over the crop's outer 10 px so no frame can end in a visible edge
        d = np.abs(box(pm(f)) - box(pm(bgi))).max(-1)
        al = np.clip((d - .01) / .03, 0, 1); al = np.clip(grow(al, 2) * 1.5, 0, 1) * edge
        fr = f.copy(); fr[..., 3] = f[..., 3] * al          # straight alpha: the frame's own colour, shown only where it changed
        frames.append(fr)
    for o in rest: o.hide_render = False
    for o in bgk: o.hide_render = True
    h, w = frames[0].shape[:2]
    rows.append((ctl, np.concatenate(frames, axis=1), w, h, len(frames)))
    meta['ctl'][ctl] = {'x': px0, 'y': H - py1, 'w': w, 'h': h, 'n': len(frames)}   # y from the top, as the page counts
    print('control', ctl, len(frames), 'frames', w, 'x', h, '%.0f s' % (time.time() - t0))
if rows:
    AW = max(r[1].shape[1] for r in rows); AH = sum(r[3] for r in rows)
    atlas = np.zeros((AH, AW, 4), dtype=np.float32); y = 0
    for ctl, strip, w, h, n in rows:   # Blender images run bottom-up: lay rows from the top of the page's view
        atlas[AH - y - h:AH - y, :strip.shape[1]] = strip; meta['ctl'][ctl]['ry'] = y; y += h
    name = 'ctl_%s_%s.webp' % (view, fin)
    im = bpy.data.images.new('atlas', AW, AH, alpha=True); im.pixels[:] = atlas.ravel()
    sc.render.image_settings.file_format = 'WEBP'; sc.render.image_settings.quality = 90
    im.filepath_raw = os.path.join(out, name); im.file_format = 'WEBP'; im.save()
    meta.update({'atlas': name, 'AW': AW, 'AH': AH, 'W': W, 'H': H})
    json.dump(meta, open(os.path.join(out, 'ctl_%s_%s.json' % (view, fin)), 'w'))
    print('atlas', name, AW, AH)
