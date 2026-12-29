"""Export the matching viewer GLB texture assets and material settings."""
from pathlib import Path
from PIL import Image
from io import BytesIO
import struct,json
source=Path('../BLEND OUTPUT/viewer/models')
dest=Path('rider-maps')
dest.mkdir(exist_ok=True)
names=['SuperPoweredGoldenWarrior','Woman_01','FuturisticGirl','woman_63_10K','Survival_Character','Scifi+Male+uv']
materials={}
for i,name in enumerate(names):
 if i==3:continue
 with (source/(name+'.glb')).open('rb') as f:
  f.seek(12)
  length,kind=struct.unpack('<I4s',f.read(8))
  assert kind==b'JSON'
  glb=json.loads(f.read(length))
  start=f.tell()+8
  for mat in glb['materials']:
   data=mat.get('pbrMetallicRoughness',{})
   if 'baseColorTexture' not in data: continue
   if i==5 and mat['name'] not in ['Ga_Skin_Body','Wolf3D_Hair','Std_Eye_L','Std_Eye_R','Std_Cornea_L','Std_Cornea_R','Ga_Eyelash','suite','shoe','Blue and gold marble']:continue
   entry=dict(roughness=data.get('roughnessFactor',1),metalness=data.get('metallicFactor',1))
   for slot,tex in [('map',data['baseColorTexture']),('normalMap',mat.get('normalTexture')),('orm',data.get('metallicRoughnessTexture'))]:
    if not tex:continue
    index=glb['textures'][tex['index']]['source']
    info=glb['images'][index]
    view=glb['bufferViews'][info['bufferView']]
    f.seek(start+view.get('byteOffset',0))
    image=Image.open(BytesIO(f.read(view['byteLength'])))
    size=1024 if slot=='map' else 512
    if 'Eye' in mat['name'] or 'Cornea' in mat['name']:size=128
    image.thumbnail((size,size),Image.Resampling.LANCZOS)
    path=dest/f'{i}-{index}.webp'
    image.save(path,quality=93,method=5)
    entry[slot]=str(path.as_posix())
    if slot=='normalMap':entry['normalScale']=tex.get('scale',1)
   materials[mat['name']]=entry
print(len(materials))
Path('map-settings.json').write_text(json.dumps(materials))

