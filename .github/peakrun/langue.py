"""Relève les textes français de beta/js que l'interface anglaise laisserait en français.
`python3 .github/peakrun/langue.py` met à jour langue.txt (fragments et notes internes déjà connus) ; tests.py échoue si un nouveau texte apparaît."""
import glob, os, re, sys
ICI = os.path.dirname(os.path.abspath(__file__)); CONNUS = os.path.join(ICI, 'langue.txt')
FR = re.compile(r"[éèêàùçôîœ]|\b(le|la|les|des|du|une|un|et|avec|pour|sans|sur|dans|ton|ta|tes|toi|par|tu|est|pas|encore|vide|ensuite|charges?|faites|fais|remplacer|terminer|abandonner|masquer|supprimer|retirer|passer|courir|acheter|signer|couper|reprendre|repartir|reconnecter|connexion|erreur|appareil|semaine|saison|jour|heure|secondes|demain|niveau|rang|record de|allure|vitesse|pente|pouls|repos|facile|difficile|souliers|veste|maillot|parcours|calendrier|rivaux|objectifs?|nouveaux?|nouvelle|meilleur|dernier|séries?|plus tard|autre|boutique|carte|exercices? \d)\b|\b[ldnsjt]['’]", re.I)
def strings(s):
    # analyse simple : '…', "…" et `…` (les ${…} deviennent 12)
    out=[];i=0;n=len(s);prev=''
    while i<n:
        c=s[i]
        if s.startswith('//',i) and prev in ' \n;{}),\t': 
            i=s.find('\n',i); i=n if i<0 else i; continue
        if s.startswith('/*',i): i=s.find('*/',i)+2; continue
        if c in '\'"':
            j=i+1;b=''
            while j<n and s[j]!=c and s[j]!='\n':
                if s[j]=='\\': b+={'n':'\n',"u":'\\u'}.get(s[j+1],s[j+1]); j+=2
                else: b+=s[j]; j+=1
            out.append(b); i=j+1; prev=c; continue
        if c=='`':
            j=i+1;b=''
            while j<n and s[j]!='`':
                if s[j]=='\\': b+=s[j+1]; j+=2
                elif s.startswith('${',j):
                    d=1;k=j+2
                    while k<n and d:
                        if s[k]=='{':d+=1
                        elif s[k]=='}':d-=1
                        elif s[k]=='`':
                            k+=1
                            dd=0
                            while k<n and (s[k]!='`' or dd):
                                if s.startswith('${',k): dd+=1;k+=1
                                elif s[k]=='}' and dd: dd-=1
                                k+=1
                        k+=1
                    out+=strings(s[j+2:k-1]); b+='12'; j=k
                else: b+=s[j]; j+=1
            out.append(b); i=j+1; prev=c; continue
        prev=c; i+=1
    return out


def textes(racine):
    S = set()
    for f in sorted(glob.glob(os.path.join(racine, 'js', '*.js'))):
        if '00-i18n' in f: continue
        for q in strings(open(f, encoding='utf-8').read()):
            for x in re.split(r'<[^>]*>|\n', q):
                x = x.replace('&nbsp;', ' ').strip()
                if 3 < len(x) < 420 and FR.search(x) and re.search(r'[A-Za-zà-ÿ]{3}', x) and not re.match(r'^[a-z\-_.#\[\]=>:,()]+$', x): S.add(x)
    return sorted(S)

NON_TRADUITS = "L => { const say = x => T(x) !== x ? T(x) : x.split(/(?<=[.!?])\\s+/).map(T).join(' '); return L.filter(x => say(x) === x); }"

if __name__ == '__main__':
    from playwright.sync_api import sync_playwright
    L = textes(os.path.join(ICI, '..', '..', 'beta'))
    with sync_playwright() as p:
        pg = p.chromium.launch().new_context(service_workers='block').new_page(); pg.goto(sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8777/beta/program/'); pg.wait_for_timeout(1500)
        R = pg.evaluate(NON_TRADUITS, L)
    open(CONNUS, 'w', encoding='utf-8').write('\n'.join(x.replace('\n', ' ') for x in R) + '\n'); print(len(R), 'textes connus')
