import json,gzip,base64,struct,sys
D=sys.argv[1]
V=[];F=[];G={};g=None
for l in open(D+'/3dobjs/base.obj'):
    p=l.split()
    if not p: continue
    if p[0]=='v': V.append([float(x) for x in p[1:4]])
    elif p[0]=='g': g=p[1]
    elif p[0]=='f':
        idx=[int(s.split('/')[0])-1 for s in p[1:]]
        G.setdefault(g,set()).update(idx)
        if g=='body': F.append(idx)
def morph(n,w):
    for l in gzip.open(D+'/targets/macrodetails/'+n,'rt'):
        p=l.split()
        if len(p)!=4 or p[0].startswith('#'): continue
        i=int(p[0])
        for k in range(3): V[i][k]+=w*float(p[k+1])
if sys.argv[2]=='f':
    m=.35
    morph('universal-female-young-maxmuscle-averageweight.target.gz',m)
    morph('universal-female-young-averagemuscle-averageweight.target.gz',1-m)
    morph('caucasian-female-young.target.gz',1)
    morph('proportions/female-young-maxmuscle-averageweight-idealproportions.target.gz',.8)
    import os
    def T(n,w):
        f=D+'/targets/'+n+'.target.gz'
        if os.path.exists(f): morph('../'+n+'.target.gz',w)
        else: print('missing',n)
    for n,w in [('stomach/stomach-tone-incr',.6),('buttocks/buttocks-volume-incr',.3),('mouth/mouth-angles-up',.45),('mouth/mouth-upperlip-volume-incr',.35),('mouth/mouth-lowerlip-volume-incr',.35),('nose/nose-scale-horiz-decr',.25),('nose/nose-scale-vert-decr',.2),('chin/chin-width-decr',.2),('head/head-oval',.5)]: T(n,w)
    for s in 'lr':
        T('cheek/%s-cheek-bones-incr'%s,.5);T('eyes/%s-eye-scale-incr'%s,.2);T('eyes/%s-eye-corner2-up'%s,.3)
    R=json.load(open(D+'/rigs/standard/rig.game_engine.json'));R=R.get('bones',R)
    W=json.load(open(D+'/rigs/standard/weights.game_engine.json'))['weights']
else:
    m=.72
    morph('universal-male-young-maxmuscle-averageweight.target.gz',m)
    morph('universal-male-young-averagemuscle-averageweight.target.gz',1-m)
    morph('caucasian-male-young.target.gz',1)
    morph('proportions/male-young-maxmuscle-averageweight-idealproportions.target.gz',.8)
    import os
    def T(n,w):
        f=D+'/targets/'+n+'.target.gz'
        if os.path.exists(f): morph('../'+n+'.target.gz',w)
        else: print('missing',n)
    for n,w in [('torso/torso-vshape-incr',.75),('torso/torso-muscle-dorsi-incr',.5),('torso/torso-muscle-pectoral-incr',.6),('stomach/stomach-tone-incr',1),
     ('chin/chin-bones-incr',.55),('chin/chin-width-incr',.35),('chin/chin-prominent-incr',.25),('mouth/mouth-angles-up',.35),('neck/neck-scale-horiz-incr',.25),
     ('arms/l-upperarm-muscle-incr',.4),('arms/r-upperarm-muscle-incr',.4),('arms/l-upperarm-shoulder-muscle-incr',.6),('arms/r-upperarm-shoulder-muscle-incr',.6)]: T(n,w)
    for n,w in [('chin/chin-bones-incr',.2),('chin/chin-prominent-incr',.1)]: T(n,w)
    for s in 'lr':
        T('cheek/%s-cheek-bones-incr'%s,.55);T('cheek/%s-cheek-volume-decr'%s,.35)
    for n,w in [('head/head-square',.25),('eyebrows/eyebrows-trans-down',.55),('eyebrows/eyebrows-angle-up',.15),('mouth/mouth-angles-up',.5),('mouth/mouth-lowerlip-volume-incr',.2),('chin/chin-width-incr',.15)]: T(n,w)
    for s in 'lr':
        T('eyes/%s-eye-height2-decr'%s,.3);T('eyes/%s-eye-height1-decr'%s,.3);T('eyes/%s-eye-height3-decr'%s,.3);T('eyes/%s-eye-eyefold-down'%s,.4);T('eyes/%s-eye-corner2-up'%s,.25)
    T('nose/nose-scale-horiz-decr',.2)
    for n,w in [('chin/chin-height-decr',.35),('chin/chin-width-incr',.05),('chin/chin-jaw-drop-decr',.2),('head/head-scale-horiz-incr',.2),('nose/nose-scale-vert-decr',.2)]: T(n,w)
    R=json.load(open(D+'/rigs/standard/rig.game_engine.json'));R=R.get('bones',R)
    W=json.load(open(D+'/rigs/standard/weights.game_engine.json'))['weights']
def mean(ix): return [sum(V[i][k] for i in ix)/len(ix) for k in range(3)]
def pt(h):
    s=h['strategy']
    if s=='CUBE': return mean(G[h['cube_name']])
    if s=='MEAN': return mean(h['vertex_indices'])
    return V[h['vertex_index']]
names=[];
def add(n):
    if n in names: return
    if R[n].get('parent'): add(R[n]['parent'])
    names.append(n)
for n in R: add(n)
bones=[{'n':n,'p':names.index(R[n]['parent']) if R[n].get('parent') else -1,'h':pt(R[n]['head']),'t':pt(R[n]['tail'])} for n in names]
inf={}
for bn,lst in W.items():
    if bn not in names: continue
    for i,w in lst: inf.setdefault(i,[]).append((w,names.index(bn)))
used=sorted({i for f in F for i in f});re={v:i for i,v in enumerate(used)}
pos=[c for i in used for c in V[i]]
si=[];sw=[]
for i in used:
    a=sorted(inf.get(i,[(1,0)]),reverse=True)[:4];s=sum(w for w,_ in a)
    a+= [(0,0)]*(4-len(a))
    si+=[b for _,b in a];sw+=[int(round(255*w/s)) for w,_ in a]
tri=[]
for f in F:
    q=[re[i] for i in f]
    for k in range(1,len(q)-1): tri+=[q[0],q[k],q[k+1]]
b=lambda fmt,a:base64.b64encode(struct.pack('<%d%s'%(len(a),fmt),*a)).decode()
eyes=[mean(G['joint-l-eye']),mean(G['joint-r-eye'])]
json.dump({'pos':b('h',[int(round(x*2000)) for x in pos]),'tri':b('H',tri),'si':b('B',si),'sw':b('B',sw),'bones':bones,'eyes':eyes},open(sys.argv[3],'w'),separators=(',',':'));t=open(sys.argv[3]).read();open(sys.argv[3],'w').write('(window.COACH_BODY=window.COACH_BODY||{}).'+sys.argv[2]+'='+t+';\n')
print(len(used),len(tri)//3,len(bones))
