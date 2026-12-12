import re,os
d='dist';h=open(d+'/index.html').read()
def js(m):
    f=m.group(0);src=re.search(r'src="/?([^"]+)"',f).group(1)
    if src.startswith('http'):return f
    c=open(os.path.join(d,src)).read().replace('</script','<\\/script')
    t=' type="module"' if 'type="module"' in f else ''
    return f'<script{t}>{c}</script>'
h=re.sub(r'<script[^>]*src="[^"]+"[^>]*></script>',js,h)
def css(m):
    f=m.group(0);href=re.search(r'href="/?([^"]+)"',f).group(1)
    if href.startswith('http'):return f
    return '<style>'+open(os.path.join(d,href)).read()+'</style>'
h=re.sub(r'<link[^>]*rel="stylesheet"[^>]*>',css,h)
open('bundle.html','w').write(h);print(len(h))
