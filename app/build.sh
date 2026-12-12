set -e
cd "$(dirname "$0")"
rm -rf dist
pnpm exec parcel build index.html --dist-dir dist --no-source-maps >/dev/null 2>&1 || pnpm exec parcel build index.html --dist-dir dist --no-source-maps
python3 - <<'PY'
import re,os
d='dist';h=open(d+'/index.html').read()
h=re.sub(r'<script type=module src=(/[^\s>]+)></script>',lambda m:'<script type="module">'+open(os.path.join(d,m.group(1).lstrip('/'))).read().replace('</script','<\\/script')+'</script>',h)
h=re.sub(r'<link rel=stylesheet href=(/[^\s>]+)>',lambda m:'<style>'+open(os.path.join(d,m.group(1).lstrip('/'))).read()+'</style>',h)
open('bundle.html','w').write(h);print('bundle',len(h))
PY
