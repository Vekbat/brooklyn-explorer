"""Run the dependency graph from the project root. Skip these data stages when building from the bundled assets.
python scripts/rebuild.py --list
python scripts/rebuild.py --start model
A nonzero child exit stops the run at that step. Inputs are cached under cache/.
"""
import argparse,os,time,subprocess,sys,shlex,json,hashlib
from pathlib import Path
root=Path(__file__).resolve().parents[1]
os.chdir(root)
steps={
 'acquire':['fetch pilot','fetch full','fetch skyline','other','filings','coverage','sh scripts/dem.sh','lidar','context','harbor','ortho pilot','ortho full'],
 'ground':['terrain dem','canal','quays','terrain pilot','terrain full','terrain outer','shore'],
 'model':['city','backdrop','rooflines','shadowcity'],
 'street':['street','ramps','routes','streetsurface','addresses','traffic','parkwalk','civic','fulton --write --verify','brownstones --write','buses','commons --write','vinegar --write','ferry --write','lowrise --write'],
 'williamsburg':['wburg_survey','wburg_city_sources','wburg_terrain','wburg_ground','wburg_city','williamsburg','wburg_ground_check'],
 'east':['east_boundary','east_survey','east_terrain','east_ground','east_quays','east_city_sources','yard_access','east_routes','east_city'],
 'full':['full_boundary','full_survey','full_sources','full_terrain','full_ground','northWilliamsburg','southWilliamsburg','full_city'],
 'materials':['materials','sky','assets','node scripts/models.mjs'],
 'mobile':['node scripts/mobile.mjs'],
 'validate':['eastbank --check','grade_check','manifest','node tests/geometry.mjs']
}
def hashes():
 output={}
 for collection in ('public','data'):
  for p in sorted((root/collection).rglob('*')):
   if p.is_file() and not p.name.startswith('.'):
    output[p.relative_to(root).as_posix()]=hashlib.sha256(p.read_bytes()).hexdigest()
 return output
def invoke(cmd):
 words=shlex.split(cmd)
 if words[0] not in ['node','sh']:
  words=[sys.executable,'scripts/'+words[0]+'.py']+words[1:]
 subprocess.run(words,cwd=root,check=True)
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__,formatter_class=argparse.RawDescriptionHelpFormatter)
 p.add_argument('--start',choices=steps,default='acquire')
 p.add_argument('--through',choices=steps,default='validate')
 p.add_argument('--list',action='store_true')
 p.add_argument('--hashes',type=Path,help='Only hash current public/ and data/ into this file')
 args=p.parse_args()
 if args.hashes:
  args.hashes.write_text(json.dumps(hashes(),indent=1)+'\n')
  sys.exit()
 keys=list(steps)
 active=keys[keys.index(args.start):keys.index(args.through)+1]
 if not active:p.error('Select stages in their dependency order')
 if args.list:
  for name in active:print(name,', '.join(steps[name]))
  sys.exit()
 for directory in ['docs','cache','data','evidence','public/world']:(root/directory).mkdir(exist_ok=True,parents=True)
 start=time.monotonic()
 for name in active:
  for cmd in steps[name]:
   print(f'\n[{name}] {cmd}',flush=True)
   try:invoke(cmd)
   except (subprocess.CalledProcessError,KeyboardInterrupt):
    print(f'Check {cmd} before resuming with --start {name}',file=sys.stderr)
    sys.exit(1)
 print('Finished',', '.join(active),'in',round(time.monotonic()-start,2),'seconds')
