# kb_world.py — ışık setleri: night (lambalar), sky (gökyüzü), sun (güneş), all (önizleme: gündüz+lamba)
import bpy, math
from mathutils import Vector, Euler
from kb_lib import lin, tb

SUN_DIR = Vector((9, 13, -12)).normalized()      # three koordinatında güneşe doğru (gündüz)

def _world(sky_strength, ground_strength=0.0, color_sky=0xbcd2f0, color_hor=0xe8eef5, color_gnd=0x5a5048):
    w = bpy.data.worlds.get('W') or bpy.data.worlds.new('W')
    bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree; N = nt.nodes; L = nt.links
    for n in list(N):
        N.remove(n)
    out = N.new('ShaderNodeOutputWorld')
    bg = N.new('ShaderNodeBackground')
    L.new(bg.outputs['Background'], out.inputs['Surface'])
    if sky_strength <= 0 and ground_strength <= 0:
        bg.inputs['Color'].default_value = (0, 0, 0, 1); bg.inputs['Strength'].default_value = 0
        return
    tc = N.new('ShaderNodeTexCoord')
    sep = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'], sep.inputs['Vector'])
    ramp = N.new('ShaderNodeValToRGB')
    L.new(sep.outputs['Z'], ramp.inputs['Fac'])
    # Z: -1..1 → fac (Generated world coords = yön); ramp 0..1 aralığı için map
    mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = -1; mr.inputs['From Max'].default_value = 1
    L.new(sep.outputs['Z'], mr.inputs['Value']); L.new(mr.outputs['Result'], ramp.inputs['Fac'])
    cr = ramp.color_ramp
    cr.elements[0].position = 0.0; cr.elements[0].color = (*[c * ground_strength for c in lin(color_gnd)], 1)
    cr.elements[1].position = 1.0; cr.elements[1].color = (*[c * sky_strength for c in lin(color_sky)], 1)
    e = cr.elements.new(0.49); e.color = (*[c * ground_strength * 1.3 for c in lin(color_gnd)], 1)
    e = cr.elements.new(0.515); e.color = (*[c * sky_strength * 1.15 for c in lin(color_hor)], 1)
    L.new(ramp.outputs['Color'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = 1.0

def _sun(on, strength=4.0, color=0xfff0dc):
    s = bpy.data.objects.get('SUN')
    if not s:
        ld = bpy.data.lights.new('SUN', 'SUN'); s = bpy.data.objects.new('SUN', ld)
        bpy.context.scene.collection.objects.link(s)
    s.data.energy = strength if on else 0.0
    s.data.color = lin(color); s.data.angle = math.radians(1.2)
    d = tb(SUN_DIR)          # blender yönü (güneşe doğru)
    # güneş ışığı -Z yönünde parlar: -Z'yi -d'ye çevir
    s.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    s.hide_render = not on

def _lamps(on, k=1.0):
    for o in bpy.data.objects:
        if o.type == 'LIGHT' and o.get('kind') in ('lamp',):
            o.hide_render = not on
    for m in bpy.data.materials:
        if m.node_tree and 'Principled BSDF' in m.node_tree.nodes:
            bs = m.node_tree.nodes['Principled BSDF']
            if '_emitI' not in m:
                m['_emitI'] = bs.inputs['Emission Strength'].default_value
            bs.inputs['Emission Strength'].default_value = m['_emitI'] * (k if on else 0.0)

def setup(which):
    if which == 'night':
        _world(0.0); _sun(False); _lamps(True)
    elif which == 'sky':
        _world(1.0, 0.25); _sun(False); _lamps(False)
    elif which == 'sun':
        _world(0.0); _sun(True); _lamps(False)
    elif which == 'day':
        _world(1.0, 0.25); _sun(True); _lamps(True)
    elif which == 'dusk':
        _world(0.25, 0.06, 0x9fb0d8, 0xf0b088); _sun(False); _lamps(True)
