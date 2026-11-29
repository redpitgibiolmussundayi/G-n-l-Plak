import json, os, sys, urllib.request, concurrent.futures as cf
UA={'User-Agent':'Mozilla/5.0 (X11; Linux x86_64) GonulPlak-asset-fetch/1.0'}
RQ=lambda u: urllib.request.Request(u, headers=UA)
API='https://api.polyhaven.com/files/'
def get(url, path):
    if os.path.exists(path) and os.path.getsize(path) > 0: return path
    os.makedirs(os.path.dirname(path), exist_ok=True)
    for i in range(3):
        try:
            with urllib.request.urlopen(RQ(url), timeout=60) as r, open(path, 'wb') as f: f.write(r.read()); return path
        except Exception as e: err = e
    print('FAIL', url, err); return None
def files(aid): 
    with urllib.request.urlopen(RQ(API + aid), timeout=60) as r: return json.load(r)
TEX = {'floor_tiles_06':'2k','herringbone_parquet':'1k','wooden_panels':'1k','beige_wall_002':'1k','ceiling_interior':'1k','dark_wood':'1k','wood_table_worn':'1k','lacquered_cherry_wood':'1k','fabric_pattern_07':'1k','gingham_check':'1k','quatrefoil_jacquard_fabric':'1k','velour_velvet':'1k','fine_grained_wood':'1k','walnut_veneer':'1k'}
MOD = ['hanging_industrial_lamp','caged_hanging_light','wall_clock','dartboard','CashRegister_01','standing_chalkboard_01','potted_plant_01','potted_plant_02','potted_plant_04','pachira_aquatica_01','calathea_orbifolia_01','brass_vase_01','brass_pot_01','vintage_cabinet_01','plastic_crate_01','wooden_bookshelf_worn','book_encyclopedia_set_01','decorative_book_set_01','chess_set','cigarette_pack','vintage_lighter','sofa_02','mantel_clock_01','fancy_picture_frame_01','hanging_picture_frame_02','Chandelier_02','throw_pillows_01']
jobs = []
for t, res in TEX.items():
    f = files(t)
    for k, key in [('Diffuse','diff'),('nor_gl','nor'),('Rough','rough'),('AO','ao')]:
        if k in f and res in f[k]:
            d = f[k][res]; fmt = 'jpg' if 'jpg' in d else 'png'
            jobs.append((d[fmt]['url'], f'/home/claude/khnew/assets/tex/{t}_{key}.{fmt}'))
for m in MOD:
    f = files(m)
    if 'gltf' not in f or '1k' not in f['gltf']: print('no gltf', m, list(f.keys())); continue
    g = f['gltf']['1k']['gltf']
    jobs.append((g['url'], f'/home/claude/khnew/assets/models/{m}/{os.path.basename(g["url"])}'))
    for p, inc in g.get('include', {}).items(): jobs.append((inc['url'], f'/home/claude/khnew/assets/models/{m}/{p}'))
print(len(jobs), 'files')
with cf.ThreadPoolExecutor(8) as ex: res = list(ex.map(lambda j: get(*j), jobs))
print('ok', sum(1 for r in res if r))
