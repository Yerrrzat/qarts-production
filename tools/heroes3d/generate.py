import shutil,time,os,sys
from PIL import Image
from gradio_client import Client,handle_file
A='../../site/orle/a/';fails=0
for pre in 'ytc':
  for n in ['arlan','aya','tay','batyr','mira','dan','ali']:
    k=f'{pre}_{n}';out=f'glb/{k}.glb'
    if os.path.exists(out): continue
    im=Image.open(A+k+'.webp').convert('RGBA');s=int(max(im.size)*1.1);c=Image.new('RGBA',(s,s),(0,0,0,0));c.paste(im,((s-im.width)//2,(s-im.height)//2),im);c.resize((1024,1024),Image.LANCZOS).save(f'png/{k}.png')
    t=time.time()
    try:
        cl=Client('trellis-community/TRELLIS',verbose=False);cl.predict(api_name='/start_session')
        p=cl.predict(handle_file(f'png/{k}.png'),api_name='/preprocess_image');p=p['path'] if isinstance(p,dict) else p
        r=cl.predict(handle_file(p),[],1,mesh_simplify=0.92,texture_size=2048,api_name='/generate_and_extract_glb');shutil.copy(r[2] or r[1],out);fails=0
        print(k,'ok',round(time.time()-t),flush=True)
    except Exception as e:
        print(k,'ERR',str(e)[:300],flush=True);fails+=1
        if 'quota' in str(e).lower() or fails>=3: sys.exit('stop')
