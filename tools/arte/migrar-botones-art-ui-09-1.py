import re,sys
LEG={'mini','pri','sq','danger','ghost'}
tot=0
for p in sys.argv[1:]:
    s=open(p).read(); n=0
    def fix(m):
        global n
        tag=m.group(0)
        cm=re.search(r'class="([^"]*)"',tag)
        if not cm: return tag
        v=cm.group(1)
        if 'orn-btn' in v: return tag
        first=re.findall(r"^[\w\- ]*",v)[0].split()
        if not (set(first)&LEG): return tag
        add='orn-btn'+(' orn-sm' if ('mini' in first or 'sq' in first) else '')
        n+=1
        return tag[:cm.start(1)]+add+' '+v+tag[cm.end(1):]
    s2=re.sub(r'<button\b[^>]*?class="[^"]*"',fix,s)
    if n: open(p,'w').write(s2); print(p,n); tot+=n
print('total',tot)
