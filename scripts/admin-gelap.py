# Buat ulang aturan mode gelap admin: python3 scripts/admin-gelap.py app/globals.css
import re, colorsys, sys
css = open(sys.argv[1]).read()
MARK = "/* ===== MODE GELAP (otomatis) ===== */"
if MARK in css: css = css[:css.index(MARK)]

def hx(h):
    h=h[1:]
    if len(h)==3: h="".join(c*2 for c in h)
    return tuple(int(h[i:i+2],16)/255 for i in (0,2,4))
def tohex(r,g,b): return "#%02x%02x%02x"%tuple(round(max(0,min(1,v))*255) for v in (r,g,b))
def peta(h, jenis):
    r,g,b=hx(h); H,L,S=colorsys.rgb_to_hls(r,g,b)
    if jenis=="bg":
        if L>0.82:   # permukaan terang -> gelap, rona dipertahankan
            L2=0.085+(1-L)*0.9; S2=min(S,0.45)*0.6
            return tohex(*colorsys.hls_to_rgb(H,L2,S2))
        return h
    if jenis=="border":
        if L>0.7: return tohex(*colorsys.hls_to_rgb(H,0.17+(1-L)*0.5,min(S,0.3)*0.5))
        return h
    # teks
    if L<0.5:
        L2=1-L*0.85
        if S>0.25: L2=min(L2,0.72)
        return tohex(*colorsys.hls_to_rgb(H,L2,min(1,S*1.05)))
    return h

HEX=re.compile(r"#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b")
def jenis(prop):
    if prop in ("background","background-color"): return "bg"
    if prop.startswith("border") or prop.startswith("outline"): return "border"
    if prop in ("color","accent-color","fill","stroke","caret-color"): return "teks"
    return None

def olah(blok, out, wrap=None):
    i=0
    while i<len(blok):
        j=blok.find("{",i)
        if j<0: break
        sel=blok[i:j].strip()
        if sel.startswith("@media"):
            d=1;k=j+1
            while d: d+= {"{":1,"}":-1}.get(blok[k],0); k+=1
            sub=[]; olah(blok[j+1:k-1], sub)
            if sub: out.append(sel+" {\n"+"\n".join(sub)+"\n}")
            i=k; continue
        k=blok.find("}",j); body=blok[j+1:k]; i=k+1
        if sel.startswith("@") or "/*" in sel: sel=re.sub(r"/\*.*?\*/","",sel,flags=re.S).strip()
        sels=[s.strip() for s in sel.split(",") if s.strip()]
        if not sels or not all(s.startswith(".pd") for s in sels): continue
        decl=[]
        for d in body.split(";"):
            if ":" not in d: continue
            p,v=d.split(":",1); p=p.strip(); j2=jenis(p)
            if p=="background" and "gradient" in v: j2="bg"
            if not j2 or not HEX.search(v): continue
            v2=HEX.sub(lambda m: peta(m.group(0),j2), v)
            if v2!=v: decl.append(f"{p}:{v2.strip()}")
        if decl:
            ns=", ".join((".pd-gelap"+s[3:]) if re.match(r"\.pd(?![\w-])",s) else ".pd-gelap "+s for s in sels)
            out.append(ns+" { "+"; ".join(decl)+"; }")
out=[]
olah(re.sub(r"/\*.*?\*/","",css,flags=re.S), out)
tambahan = """
.pd-gelap { color-scheme: dark; }
.pd-gelap .pd-modal { background: rgba(0,0,0,.6); }
.pd-gelap .pd-total { background: #173322; border: 1px solid #24452f; }
.pd-gelap .pd-batang__trek, .pd-gelap .pd-total__bar { background: #26302b; }
.pd-gelap .pd-dd__isi, .pd-gelap .pd-modal__box, .pd-gelap .pd-menu { box-shadow: 0 14px 34px rgba(0,0,0,.55); }
.pd-gelap .pd-chips button span { color: inherit; }
.pd-gelap .pd-chips button.is-on, .pd-gelap .pd-btn2--hijau, .pd-gelap .pd-transport { background: #2f7a35 !important; color: #fff !important; }
.pd-gelap .pd-chips button.is-on span { color: #fff !important; }
.pd-gelap .pd-tabel--v2 thead th { background: #1a211d !important; color: #8f9a93 !important; font-weight: 600; border-bottom: 1px solid #2b342f !important; }
.pd-gelap .pd-tabel--v2 thead input[type=checkbox] { accent-color: #2f7a35; }
.pd-gelap input::placeholder { color: #6f7a74; }
.pd-gelap ::-webkit-scrollbar { width: 10px; height: 10px; }
.pd-gelap ::-webkit-scrollbar-thumb { background: #34403a; border-radius: 99px; }
.pd-gelap ::-webkit-scrollbar-track { background: transparent; }
"""
open(sys.argv[1],"w").write(css.rstrip()+"\n\n"+MARK+"\n"+"\n".join(out)+"\n"+tambahan)
print(len(out),"aturan")
