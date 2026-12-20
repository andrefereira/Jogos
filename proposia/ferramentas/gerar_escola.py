import re,json,html
# Uso: python gerar_escola.py PASTA_DO_PROJETO  (lê body/b01, p02, p03a, p03b e grava js/escola.js)
import sys,os
P=sys.argv[1]
src=''.join(open(os.path.join(P,'body',f),encoding='utf-8').read()+'\n' for f in ['b01.tex','p02.tex','p03a.tex','p03b.tex'])
src=re.sub(r'(?<!\\)%.*','',src)
def arg(s,i):
    # s[i]=='{' -> return (content,end)
    assert s[i]=='{',s[i:i+30]
    d=0
    for j in range(i,len(s)):
        if s[j]=='{' and s[j-1]!='\\':d+=1
        elif s[j]=='}' and s[j-1]!='\\':
            d-=1
            if d==0:return s[i+1:j],j+1
    raise Exception('unbalanced')
def macro(s,name,n,fn):
    out='';i=0;pat='\\'+name
    while True:
        k=s.find(pat,i)
        if k<0:out+=s[i:];return out
        e=k+len(pat)
        if e<len(s) and s[e].isalpha(): out+=s[i:e];i=e;continue
        j=e
        while j<len(s) and s[j]==' ':j+=1
        if j<len(s) and s[j]=='[':j=s.index(']',j)+1
        args=[]
        for _ in range(n):
            while s[j] in ' \n':j+=1
            a,j=arg(s,j);args.append(a)
        out+=s[i:k]+fn(*args);i=j
SYM=[('\\leftrightarrow','↔'),('\\rightarrow','→'),('\\to ','→ '),('\\neg','¬'),('\\land','∧'),('\\wedge','∧'),('\\lor','∨'),('\\vee','∨'),('\\therefore','∴'),('\\times','×'),('\\neq','≠'),('\\geq','≥'),('\\leq','≤'),('\\cdot','·'),('\\circ','°'),('\\sim','~'),('\\ldots','…'),('\\dots','…'),('\\quad',' '),('\\qquad',' '),('\\,',' '),('\\;',' '),('\\nobreakdash',''),('\\hfill',' '),('\\%','%'),('\\&','&amp;'),('``','“'),("''",'”'),('\\{','{'),('\\}','}')]
def inline(t):
    t=t.replace('\\(','').replace('\\)','')
    for m,r in [('pp','<b>p</b>'),('qq','<b>q</b>'),('rr','<b>r</b>'),('sss','<b>s</b>')]:
        t=re.sub(r'\\'+m+r'(\{\})?(?![a-zA-Z])',r,t)
    t=macro(t,'smiley',0,lambda:'🙂');t=macro(t,'frownie',0,lambda:'🙁');t=macro(t,'checked',0,lambda:'✓');t=macro(t,'SENHOR',0,lambda:'SENHOR')
    t=macro(t,'bigcirc',0,lambda:'○')
    t=macro(t,'initial',2,lambda a,b:a+b)
    t=macro(t,'linha',0,lambda:'____')
    t=macro(t,'rule',2,lambda a,b:'____')
    t=macro(t,'frac',2,lambda a,b:f'{a}/{b}')
    t=macro(t,'small',0,lambda:'');t=macro(t,'scshape',0,lambda:'')
    for nm in ['nm','mathrm','text','mbox','textsc']:
        t=macro(t,nm,1,lambda a:a)
    t=macro(t,'color',1,lambda a:'')
    t=macro(t,'mathbf',1,lambda a:'<b>'+a+'</b>')
    t=macro(t,'textbf',1,lambda a:'<b>'+a+'</b>')
    t=macro(t,'textit',1,lambda a:'<i>'+a+'</i>');t=macro(t,'emph',1,lambda a:'<i>'+a+'</i>')
    t=macro(t,'prop',1,lambda a:'“'+a+'”')
    t=macro(t,'biblia',2,lambda a,b:f'<i>“{a}”</i> ({b})')
    t=macro(t,'conc',1,lambda a:'∴ '+a)
    for a,b in SYM:t=t.replace(a,b)
    t=t.replace('$','').replace('~',' ')
    t=re.sub(r'\^\{?(\w+)\}?',r'<sup>\1</sup>',t)
    t=re.sub(r'\\(vspace|hspace)\*?\{[^}]*\}','',t)
    t=re.sub(r'\\(noindent|centering|par|medskip|bigskip|smallskip|newpage|Large|LARGE|hline|toprule|midrule|bottomrule|arraybackslash)\b','',t)
    t=re.sub(r'\\rowcolor(\[[^\]]*\])?\{[^}]*\}','',t)
    t=re.sub(r'\\renewcommand\{\\arraystretch\}\{[^}]*\}','',t);t=re.sub(r'\\setlength\{\\tabcolsep\}\{[^}]*\}','',t)
    t=re.sub(r'\{([^{}\\]*)\}',r'\1',t)
    return t
def table(body):
    body=re.sub(r'\\(hline|toprule|midrule|bottomrule)','',body)
    rows=[r for r in re.split(r'\\\\',body) if r.strip()]
    h='<table>'
    for i,r in enumerate(rows):
        cells=[inline(c.strip()) for c in r.split('&')]
        if all(not c for c in cells):continue
        tag='th' if i==0 else 'td'
        h+='<tr>'+''.join(f'<{tag}>{c}</{tag}>' for c in cells)+'</tr>'
    return h+'</table>'
def lines(body,cls):
    rows=[r for r in re.split(r'\\\\|\n\s*\n',body) if r.strip()]
    out=[]
    for r in rows:
        cells=[inline(c.strip()) for c in r.split('&')]
        out.append('<div>'+' '.join(f'<span>{c}</span>' for c in cells if c)+'</div>')
    return f'<div class="{cls}">'+''.join(out)+'</div>'
def blocks(t):
    # environments
    def env(m):
        name=m.group(1);rest=m.group(2)
        return ENV(name,rest)
    out=[];i=0
    while True:
        k=t.find('\\begin{',i)
        if k<0: out.append(para(t[i:]));break
        out.append(para(t[i:k]))
        name,e=arg(t,k+6)
        # find matching end
        d=1;j=e
        while d:
            a=t.find('\\begin{'+name+'}',j);b=t.find('\\end{'+name+'}',j)
            if a!=-1 and a<b:d+=1;j=a+1
            else:d-=1;j=b+1
        inner=t[e:j-1];endpos=j-1+len('\\end{'+name+'}')
        out.append(ENV(name,inner));i=endpos
    return ''.join(out)
def para(t):
    t=t.strip()
    if not t:return ''
    ps=[p.strip() for p in re.split(r'\n\s*\n',t) if p.strip()]
    res=''
    for p in ps:
        p=inline(p).replace('\\\\','<br>')
        p=re.sub(r'\s+',' ',p).strip()
        if p:res+=f'<p>{p}</p>'
    return res
def ENV(name,inner):
    if name in('atividade','tikzpicture','figure'):return ''
    if name in('regra','cuidado','curiosidade','tcolorbox'):
        title=''
        s=inner.lstrip()
        if name!='tcolorbox' and s.startswith('{'):
            title,e=arg(s,0);inner=s[e:]
        elif s.startswith('['):inner=s[s.index(']')+1:]
        return f'<div class="caixa {name}"><div class="caixa-t">{inline(title) if title else name.capitalize()}</div>{blocks(inner)}</div>'
    if name in('tabular','tabularx'):
        s=inner.lstrip()
        if name=='tabularx':_,e=arg(s,0);s=s[e:].lstrip()
        _,e=arg(s,0);return table(s[e:])
    if name=='argumento':return lines(inner,'arg')
    if name=='prova':return table('Linha & Proposição & Carimbo \\\\'+inner).replace('<table>','<table class="prova">')
    if name in('itemize','enumerate'):
        s=re.sub(r'^\s*\[[^\]]*\]','',inner)
        items=[x for x in re.split(r'\\item(?:\[[^\]]*\])?',s) if x.strip()]
        tg='ol' if name=='enumerate' else 'ul'
        return f'<{tg}>'+''.join('<li>'+re.sub(r'</?p>','',blocks(x))+'</li>' for x in items)+f'</{tg}>'
    if name in('center','minipage','quote','multicols'):
        s=inner
        if name=='minipage':s=re.sub(r'^\s*(\[[^\]]*\])?\{[^}]*\}','',s)
        return blocks(s)
    return blocks(inner)
src=macro(src,'versiculo',2,lambda ref,txt:'\\begin{quote}<i>“'+txt+'”</i> ('+ref+')\\end{quote}')
src=re.sub(r'\\includegraphics(\[[^\]]*\])?\{[^}]*\}','',src)
src=re.sub(r'\\fimlicao','',src)
parts=re.split(r'\\licao\{([IVXL]+)\}\{(\d+)\}',src)
out={}
for i in range(1,len(parts),3):
    body=parts[i+2]
    body=re.sub(r'\\begin\{atividade\}.*?\\end\{atividade\}','',body,flags=re.S)
    body=re.split(r'\\part\*?\{|\\chapter\*?\{',body)[0]
    h=blocks(body)
    h=h.replace('\\','')
    out[int(parts[i+1])]=h
dest=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','js','escola.js')
open(dest,'w',encoding='utf-8').write('// Conteúdo da Escola: o texto de cada lição, tirado da apostila (body/*.tex) sem as atividades.\n// Gerado por ferramentas/gerar_escola.py; para corrigir, edite a apostila e gere de novo.\nexport const ESCOLA = '+json.dumps(out,ensure_ascii=False,indent=0)+';\n')
print(sum(len(v) for v in out.values()))
import collections
left=collections.Counter(re.findall(r'\\[a-zA-Z]+',''.join(out.values())));print(left.most_common(20))
