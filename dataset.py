"""Run from the root of a pinned checkout. Python 3.10+."""
import hashlib, io, json, re, sys, wave
from pathlib import Path

def check(ok, label):
    if not ok:
        raise ValueError(label)

def safe(base, name):
    check(re.fullmatch(r'[A-Za-z0-9_][A-Za-z0-9_.-]*(?:/[A-Za-z0-9_][A-Za-z0-9_.-]*)*', name), name)
    p=base/name
    check(p.resolve()==base.resolve()/name, name)
    return p

def read(base, f):
    b=safe(base,f['path']).read_bytes()
    check(type(f['bytes']) is int and len(b)==f['bytes'] and hashlib.sha256(b).hexdigest()==f['sha256'], f['path'])
    return b

def load(p):
    d=json.loads(p.read_bytes())
    check(type(d['schemaVersion']) is int and d['schemaVersion']==1,p)
    return d

def validate(root=Path('.'), target=None):
    seen=set()
    splits={}
    found=False
    entries=load(root/'catalog.json')['datasets']
    check(entries,'empty catalog')
    for item in entries:
        key=item['id'],item['version']
        check(key not in seen,key)
        seen.add(key)
        p=safe(root,item['manifest'])
        m=load(p)
        check(key==(m['id'],m['version']) and m['cases'],p)
        verify=target==key or (target is None and not m.get('external'))
        if verify:
            found=True
        ids=set()
        for c in m['cases']:
            k=c['id']
            check(k and k not in ids and c['inputs'] and c['origins'],k)
            ids.add(k)
            split=c['split']
            check(split in ('smoke','tuning','evaluation'),k)
            ref=c['reference']
            audio=m['task'] in ('speech-transcription','audio-fusion')
            if audio:
                check(c['language'] in ('nl','en'),k)
                check(len(c['inputs'])==(1 if m['task']=='speech-transcription' else 2),k)
            for origin in c['origins']+[f['sha256'] for f in c['inputs']]:
                used=splits.setdefault(origin,set())
                used.add(split)
                check('evaluation' not in used or len(used)==1,origin)
            end=[]
            for f in c['inputs']:
                safe(p.parent,f['path'])
                if audio:
                    check(type(f['startSample']) is int and f['startSample']>=0 and f['sampleRateHz']==16000 and type(f['samples']) is int and f['samples']>0,k)
                    end.append(f['samples']+f['startSample'])
                if verify:
                    b=read(p.parent,f)
                    if audio:
                        with wave.open(io.BytesIO(b),'rb') as w:
                            check(w.getparams()[:4]==(1,2,16000,f['samples']) and len(w.readframes(f['samples']))==2*f['samples'],k)
            if audio:
                check(min(end)>max(f['startSample'] for f in c['inputs']) and min(f['startSample'] for f in c['inputs'])==0,k)
            if ref is not None:
                safe(p.parent,ref['path'])
                if verify:
                    check(read(p.parent,ref).decode('utf8').strip(),k)
        if verify:
            print(*key,len(ids),p,hashlib.sha256(p.read_bytes()).hexdigest())
    check(found,target)

if __name__=='__main__':
    validate(target=tuple(sys.argv[1:]) or None)
