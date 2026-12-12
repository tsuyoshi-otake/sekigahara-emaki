"""Build the self-contained game with Python 3.9 or later."""
from pathlib import Path
from base64 import b64encode
import re
root=Path(__file__).resolve().parent
def read(path):
    return (root/path).read_text(encoding='utf8')
def inline(match):
    path=match[0]
    mime='font/woff' if path.endswith('.woff') else 'image/webp'
    return 'data:'+mime+';base64,'+b64encode((root/path).read_bytes()).decode()
page=read('index.html')
css=read('src/style.css').replace('../assets/','assets/')
page=page.replace('<link rel="stylesheet" href="src/style.css">','<style>'+css+'</style>\n<!--'+read('assets/OFL.txt')+'\n'+read('assets/Yuji-OFL.txt')+'-->')
page=re.sub(r'assets/(?:portraits/)?[a-z]+\.(?:webp|woff)',inline,page)
page=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+read(m[1])+'</script>',page)
(root/'sekigahara-emaki.html').write_text(page,encoding='utf8')
