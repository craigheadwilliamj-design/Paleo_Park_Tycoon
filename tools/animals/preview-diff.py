"""Which files the preview Artifact has that differ from this checkout, and which it lacks. Reads the answer of the last
list_files call out of this session's transcript, so call list_files first.

  python3 tools/animals/preview-diff.py <commit the preview was last updated from>
"""
import re,hashlib,subprocess,os,glob,sys
OLD=sys.argv[1]; t=open(max(glob.glob(os.path.expanduser('~/.claude/projects/*/*.jsonl')),key=os.path.getmtime)).read().replace('\\','')
i=[m.start() for m in re.finditer(r'"path":"art/effects/piles\.png","size":\d+,',t)][-1]; s=t[i:]; s=s[:s.index('"slug"')]
L=dict(re.findall(r'"path":"([^"]+)","size":\d+,"content_type":"[^"]+","sha256":"([0-9a-f]{64})"',s)); print(len(L),'files in the preview')
h=lambda b:hashlib.sha256(b).hexdigest()
for p,x in L.items():
    f=open(p,'rb').read() if os.path.exists(p) else b''
    if h(f)!=x: print('differs',p,'| same as '+OLD+':',h(subprocess.run(['git','show',OLD+':'+p],capture_output=True).stdout)==x)
print('missing',[p for p in subprocess.run("git ls-files src art/sheets",shell=True,capture_output=True,text=True).stdout.split() if p not in L])
