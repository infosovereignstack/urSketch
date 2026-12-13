#!/usr/bin/env python3
"""Build lightweight Hoon pages and immutable dependency-free browser bundles."""
from pathlib import Path
import hashlib
import base64
import json
import re
import tempfile

def atomic_text(path,text):
    if path.exists() and path.read_text()==text:return
    with tempfile.NamedTemporaryFile(mode='w',dir=path.parent,delete=False) as file:
        file.write(text);temporary=Path(file.name)
    temporary.replace(path)

from media_assets import media_assets, write_media
from wordlists import build as build_wordlists
from release import VERSION, LOGO_SVG, ICON_DATA_URL, FAVICON_URL

ROOT = Path(__file__).resolve().parents[1]
voicemail_host=json.loads((ROOT/'web/voicemail-config.json').read_text())['host']
if not re.fullmatch(r'~[a-z-]+',voicemail_host) or not re.search(r'^\+\+  host  '+re.escape(voicemail_host)+r'$',(ROOT/'desk/lib/ursketch-voicemail.hoon').read_text(),re.M):
    raise ValueError('Voicemail frontend and native host must match')
build_wordlists()
prompt_path=ROOT/'wordlists/telurphone-prompts.md'
telephone_prompts=re.findall(r'^- (.+)$',prompt_path.read_text(),re.M)
if not telephone_prompts or len(set(telephone_prompts))!=len(telephone_prompts):
    raise ValueError('Telurphone prompts must be nonempty and unique')
if any(not (0<len(p)<=300) or any(ord(c)<32 or ord(c)>126 for c in p) for p in telephone_prompts):
    raise ValueError('Telurphone prompts must be plain printable text, at most 300 characters')
def prompt_cord(text):return "'"+''.join('\\%02x'%ord(c) if c in "'\\" else c for c in text)+"'"
atomic_text(ROOT/'desk/lib/ursketch-telurphone-prompts.hoon',
    '::  Generated from wordlists/telurphone-prompts.md.\n|%\n++  prompts\n  ^-  (list @t)\n  :~  '+'\n      '.join(map(prompt_cord,telephone_prompts))+'\n  ==\n++  pick\n  |=  seed=@\n  ^-  @t\n  (snag (mod (mug seed) (lent prompts)) prompts)\n--\n')
servers=json.loads((ROOT/'web/servers.json').read_text())
seen=set()
for server in servers:
    if not re.fullmatch(r'~[a-z-]+',server['host']) or not re.fullmatch(r'[a-z0-9-]{1,40}',server['id']):
        raise ValueError('Invalid official room host or ID')
    if not re.fullmatch(r'[A-Za-z0-9 -]{1,48}',server['title']) or server['wordList'] not in ('default',):
        raise ValueError('Invalid official room title or word list')
    if type(server.get('capacity')) is not int or not 2<=server['capacity']<=25:
        raise ValueError('Official room capacity must be 2–25')
    key=(server['host'],server['id'])
    if key in seen:raise ValueError('Duplicate official room')
    seen.add(key)
catalog='\n'.join("    ["+s['host']+" '"+s['id']+"' '"+s['title']+"' '"+s['wordList']+"' "+str(s['capacity'])+"]" for s in servers)
atomic_text(ROOT/'desk/lib/ursketch-server-catalog.hoon',
    '::  Generated from web/servers.json by scripts/build.py.\n|%\n+$  server  [host=@p id=@t title=@t bank=@t capacity=@ud]\n++  servers\n  ^-  (list server)\n  :~\n'+catalog+'\n  ==\n--\n')
telephone_servers=json.loads((ROOT/'web/telurphone-servers.json').read_text())
seen=set()
for server in telephone_servers:
    if not re.fullmatch(r'~[a-z-]+',server['host']) or not re.fullmatch(r'phone-[a-f0-9]{8}',server['id']) or not re.fullmatch(r'[A-Za-z0-9 -]{1,48}',server['title']):
        raise ValueError('Invalid dedicated telurphone room')
    key=(server['host'],server['id'])
    if key in seen:raise ValueError('Duplicate dedicated telurphone room')
    seen.add(key)
catalog='\n'.join("    ["+r['host']+" '"+r['id']+"' '"+r['title']+"']" for r in telephone_servers)
atomic_text(ROOT/'desk/lib/ursketch-telurphone-catalog.hoon',
    '::  Generated from web/telurphone-servers.json.\n|%\n+$  server  [host=@p id=@t title=@t]\n++  servers\n  ^-  (list server)\n  :~\n'+catalog+'\n  ==\n--\n')
(ROOT/'desk/media/images/app-tile.png').write_bytes((ROOT/'web/tile.png').read_bytes())
assets = media_assets()
write_media(assets)
html = (ROOT / 'web/index.html').read_text().replace('URSKETCH_APP_VERSION', VERSION).replace('<!-- URSKETCH_LOGO -->', LOGO_SVG).replace('URSKETCH_FAVICON_URL', FAVICON_URL)
docket = ROOT / 'desk/desk.docket-0'
lines = [line for line in docket.read_text().splitlines() if not line.strip().startswith('image+')]
lines.insert(next(i for i,line in enumerate(lines) if line.strip().startswith('version+')), "  image+'"+ICON_DATA_URL+"'")
atomic_text(docket,'\n'.join(lines)+'\n')
html = html.replace('<!-- URSKETCH_CONNECT_LOGO -->', (ROOT/'web/connect-logo.svg').read_text().replace('<svg ', '<svg id="connect-logo" ', 1).replace('URSKETCH_CONNECT_LOGO_IMAGE', assets['images/ursketch-logo.png']['url']))
html = html.replace('URSKETCH_BROWSER_LOGO_URL', assets['images/ursketch-logo.png']['url'])
classic = (ROOT / 'web/classic.css').read_text()
for name in ('tools', 'hint', 'done'):
    uri = 'data:image/gif;base64,' + base64.b64encode((ROOT / f'web/classic-assets/{name}.gif').read_bytes()).decode()
    classic = classic.replace(f'CLASSIC_{name.upper()}_IMAGE', uri)
for name in ('metal', 'metal-small'):
    uri = 'data:image/svg+xml;base64,' + base64.b64encode((ROOT / f'web/classic-assets/{name}.svg').read_bytes()).decode()
    classic = classic.replace('CLASSIC_'+name.upper().replace('-', '_')+'_IMAGE', uri)
winter_css=(ROOT/'web/winter.css').read_text()
for path in sorted((ROOT/'web/theme-art').glob('winter-*.svg')):
    winter_css=winter_css.replace('THEME_ART_'+path.stem.upper().replace('-','_')+"'",'data:image/svg+xml;base64,'+base64.b64encode(path.read_bytes()).decode()+"'")
for name in ('frost','igloo'):
    winter_css=winter_css.replace('WINTER_'+name.upper()+'_IMAGE',assets['themes/winter/'+name+('.jpg' if name=='frost' else '.png')]['url'])
theme_css=(ROOT/'web/theme-art.css').read_text()+'\n'+(ROOT/'web/themes.css').read_text()+'\n'+winter_css
for path in sorted((ROOT/'web/theme-art').glob('*.svg')):
    theme_css=theme_css.replace('THEME_ART_'+path.stem.upper().replace('-','_'),'data:image/svg+xml;base64,'+base64.b64encode(path.read_bytes()).decode())
for name in ('swing','peter','goblin'):
    theme_css=theme_css.replace('SPIDER_MAN_'+name.upper()+'_IMAGE',assets['themes/spider-man/'+name+'.png']['url'])
editor_css=(ROOT/'web/theme-editor.css').read_text().replace('THEME_EDITOR_FROST_IMAGE',assets['themes/winter/frost.jpg']['url']).replace('THEME_EDITOR_CLASSIC_METAL_IMAGE','data:image/svg+xml;base64,'+base64.b64encode((ROOT/'web/classic-assets/metal.svg').read_bytes()).decode()).replace('THEME_EDITOR_LOGO_IMAGE',assets['images/ursketch-logo.png']['url'])
html = html.replace('/* URSKETCH_CSS */', (ROOT / 'web/style.css').read_text().replace('/* URSKETCH_CLASSIC */', classic).replace('/* URSKETCH_CONNECT */', (ROOT/'web/connect.css').read_text()).replace('/* URSKETCH_BROWSER */', (ROOT/'web/browser.css').read_text()+'\n'+(ROOT/'web/gallery.css').read_text()).replace('/* URSKETCH_BLINGEE */', (ROOT/'web/blingee.css').read_text()).replace('/* URSKETCH_THEMES */',theme_css))
html=html.replace('</style>',(ROOT/'web/settings-layout.css').read_text()+(ROOT/'web/social.css').read_text()+(ROOT/'web/chrome.css').read_text()+(ROOT/'web/solo.css').read_text()+(ROOT/'web/telurphone.css').read_text()+(ROOT/'web/friends-panel.css').read_text()+(ROOT/'web/voicemail.css').read_text()+editor_css+'</style>',1)
for name in ('skip', 'done'):
    uri = 'data:image/svg+xml;base64,' + base64.b64encode((ROOT / f'web/hint-{name}.svg').read_bytes()).decode()
    html = html.replace(f'DEFAULT_HINT_{name.upper()}_IMAGE', uri)
html=html.replace('/* URSKETCH_TELURPHONE */',((ROOT/'web/telephone-screens.js').read_text()+'\n'+(ROOT/'web/telurphone.js').read_text()+'\n'+(ROOT/'web/voicemail-audio.js').read_text()+'\n'+(ROOT/'web/voicemail.js').read_text()).replace('/* URSKETCH_TELEPHONE_EXAMPLES */null',json.dumps(telephone_prompts)))
html = html.replace('/* URSKETCH_DRAWING */', 'window.URSKETCH_SHIP=URSKETCH_SHIP_VALUE;/* URSKETCH_DRAWING */', 1)
html=html.replace('/* URSKETCH_SCREENSHOT */', '')
characters=json.loads((ROOT/'web/characters.json').read_text())
for entries in characters['parts'].values():
    for entry in entries:
        if entry.get('asset'):entry['url']=assets[entry['asset']]['url']
html=html.replace('/* URSKETCH_CHARACTERS */',(ROOT/'web/characters.js').read_text().replace('URSKETCH_CHARACTER_CATALOG',json.dumps(characters,separators=(',',':'))))
html = html.replace('/* URSKETCH_ARCHIVE */',(ROOT/'web/archive.js').read_text()).replace('/* URSKETCH_SKETCHBOOK */',(ROOT/'web/sketchbook.js').read_text())
html = html.replace('/* URSKETCH_DRAWING */', (ROOT / 'web/drawing.js').read_text())
html = html.replace('/* URSKETCH_GROUPS_DM */',(ROOT/'web/groups-dm.js').read_text()).replace('/* URSKETCH_FEEDBACK */',(ROOT/'web/feedback.js').read_text().replace('URSKETCH_FEEDBACK_VERSION',VERSION))
html = html.replace('/* URSKETCH_SETTINGS */', (ROOT / 'web/settings.js').read_text())
cue_urls = {Path(name).stem:asset['url'] for name,asset in assets.items() if name.startswith('audio/cues/')}
html=html.replace('/* URSKETCH_SOCIAL_CHAT */',(ROOT/'web/social-chat.js').read_text()).replace('/* URSKETCH_VOICE_CHAT */',(ROOT/'web/voice-chat.js').read_text())
html = html.replace('/* URSKETCH_SOCIAL */', (ROOT/'web/social.js').read_text()).replace('/* URSKETCH_LOUNGE */',(ROOT/'web/lounge.js').read_text()).replace('/* URSKETCH_RECOVERY */',(ROOT/'web/recovery.js').read_text())
html = html.replace('/* URSKETCH_ADMIN */', (ROOT/'web/admin.js').read_text())
html = html.replace('/* URSKETCH_FINALE */', (ROOT/'web/finale.js').read_text())
html = html.replace('/* URSKETCH_AUDIO */', (ROOT/'web/audio.js').read_text()+'\n'+(ROOT/'web/button-click.js').read_text())
discovery_host=json.loads((ROOT/'web/discovery-config.json').read_text())['host']
if not re.fullmatch(r'~[a-z-]+',discovery_host): raise ValueError('Invalid discovery coordinator')
html=html.replace('/* URSKETCH_SOLO */',(ROOT/'web/solo.js').read_text())
assert ('++  coordinator  '+discovery_host) in (ROOT/'desk/lib/ursketch-social-config.hoon').read_text(), 'Discovery coordinator mismatch'
html = html.replace('/* URSKETCH_JS */', (ROOT / 'web/app.js').read_text().replace('URSKETCH_PENCIL_URL',assets['images/pencil.svg']['url']).replace('URSKETCH_DISCOVERY_HOST', 'window.URSKETCH_DISCOVERY_HOST').replace('URSKETCH_SERVER_CATALOG',json.dumps(servers,separators=(',',':'))).replace('URSKETCH_TELURPHONE_SERVERS',json.dumps(telephone_servers,separators=(',',':'))).replace('URSKETCH_CUE_URLS', json.dumps(cue_urls)).replace('URSKETCH_VOICEMAIL_HOST',json.dumps(json.loads((ROOT/'web/voicemail-config.json').read_text())['host'])))
html=html.replace('/* URSKETCH_STORE */',(ROOT/'web/ship-store.js').read_text())
html=html.replace('/* URSKETCH_THEME_EDITOR */',(ROOT/'web/theme-editor.js').read_text())
intro = (ROOT/'web/intro.html').read_text().replace('URSKETCH_FAVICON_URL', FAVICON_URL)
settings_dialog = re.search(r'<dialog id="settings-dialog".*?</dialog>', html, re.DOTALL).group()
intro = intro.replace('<!-- URSKETCH_SETTINGS_DIALOG -->', settings_dialog).replace('/* URSKETCH_SETTINGS */', (ROOT/'web/settings.js').read_text())
intro = intro.replace('/* URSKETCH_GROUPS_DM */',(ROOT/'web/groups-dm.js').read_text()).replace('/* URSKETCH_FEEDBACK */',(ROOT/'web/feedback.js').read_text().replace('URSKETCH_FEEDBACK_VERSION',VERSION))
intro = intro.replace('/* URSKETCH_INTRO_CSS */', (ROOT/'web/intro.css').read_text()+'\n'+winter_css+'\n'+editor_css+'\n'+(ROOT/'web/settings-layout.css').read_text())
intro=intro.replace('/* URSKETCH_THEME_EDITOR */',(ROOT/'web/theme-editor.js').read_text())
intro = intro.replace('/* URSKETCH_STORE */',(ROOT/'web/ship-store.js').read_text())
intro = intro.replace('/* URSKETCH_INTRO_JS */', ((ROOT/'web/button-click.js').read_text()+'\n'+(ROOT/'web/intro.js').read_text()).replace('URSKETCH_BUTTON_CLICK_URL',assets['audio/cues/ButtonClick.mp3']['url']))
intro = intro.replace('URSKETCH_INTRO_MOTION', (ROOT/'web/intro-motion.json').read_text().strip())
for marker,name in [('VIDEO','video/intro.mp4'),('AUDIO','audio/music/theme_song.mp3'),('POSTER','images/intro-poster.jpg'),('MASK','images/intro-wordmark-mask.png'),('WORDMARK','images/ursketch-logo.png')]:
    intro = intro.replace('URSKETCH_INTRO_'+marker+'_URL', assets[name]['url'])
# Move the large inline style and script blocks into cacheable files.
def split_page(page, stem):
    open_style = page.index('<style>')
    close_style = page.index('</style>', open_style)
    css = page[open_style+len('<style>'):close_style]
    open_script = page.rindex('<script>')
    close_script = page.index('</script>', open_script)
    js = page[open_script+len('<script>'):close_script]
    if '</script' in js.lower() or '</style' in css.lower():
        raise ValueError('Inline bundle contains a closing tag')
    head = ''
    if stem == 'play':
        marker = 'window.URSKETCH_SHIP=URSKETCH_SHIP_VALUE;'
        if js.count(marker) != 1:
            raise ValueError('Ship marker missing from the page script')
        before_marker, after_marker = js.split(marker, 1)
        if before_marker.strip():
            raise ValueError('Unexpected script before the ship marker')
        # Ship and coordinator stay in the page, so tests can still rewrite them.
        head, js = marker+'window.URSKETCH_DISCOVERY_HOST='+json.dumps(discovery_host)+';', after_marker
    web = ROOT/'desk/media/web'
    web.mkdir(parents=True, exist_ok=True)
    names={}
    history_path=ROOT/'artifacts/web-bundles.json'
    history=json.loads(history_path.read_text()) if history_path.exists() else {}
    for extension, content in [('css',css),('js',js)]:
        key=stem+'.'+extension
        name=stem+'-'+hashlib.sha256(content.encode()).hexdigest()[:16]+'.'+extension
        prior=history.get(key,[])
        if isinstance(prior,list):
            previous=next((old for old in prior if old!=name),None)
        else:
            previous=prior.get('previous') if prior['version']==VERSION else prior['current']
        history[key]={'version':VERSION,'current':name,'previous':previous}
        atomic_text(web/name,content)
        names[key]=name
        for old in web.glob(stem+'-*.'+extension):
            if old.name not in (name,previous): old.unlink()
    atomic_text(history_path,json.dumps(history,indent=2)+'\n')
    def assemble(urls):
        styled = page[:open_style]+'<link rel="stylesheet" href="'+urls[names[stem+'.css']]+'">'+page[close_style+len('</style>'):open_script]
        inline = '<script>'+head+'</script>' if head else ''
        return styled+inline+'<script src="'+urls[names[stem+'.js']]+'"></script>'+page[close_script+len('</script>'):]
    return assemble
assemble_play = split_page(html, 'play')
assemble_intro = split_page(intro, 'intro')
assets = media_assets()
write_media(assets)
web_urls = {name[len('web/'):]:asset['url'] for name,asset in assets.items() if name.startswith('web/')}
html = assemble_play(web_urls)
intro = assemble_intro(web_urls)
before, after = html.split('URSKETCH_SHIP_VALUE', 1)
(ROOT/'artifacts/media-manifest.json').write_text(json.dumps({k:{field:value for field,value in v.items() if field!='data'} for k,v in assets.items()},indent=2)+'\n')

def cord(text):
    # Keep generated source literals bounded as well as the import command.
    if len(text)>8192:
        return '(rap 3 ~['+' '.join(cord(text[i:i+8192]) for i in range(0,len(text),8192))+'])'
    return "'" + ''.join('\\%02x' % b if b in (10,13,39,92) or b < 32 or b > 126 else chr(b) for b in text.encode()) + "'"

result = "::  Generated by scripts/build.py; edit web/ sources.\n|%\n++  index\n  |=  who=@p\n  ^-  @t\n  (cat 3 " + cord(before) + " (cat 3 (cat 3 '\\27' (cat 3 (scot %p who) '\\27')) " + cord(after) + "))\n++  intro\n  ^-  @t\n  " + cord(intro) + "\n--\n"
atomic_text(ROOT/'desk/lib/ursketch-assets.hoon',result)
print(f'Embedded {len(html.encode())+len(intro.encode()):,} bytes of markup → desk/lib/ursketch-assets.hoon')
print('Bundles: '+', '.join(f"{name} {asset['bytes']:,} bytes" for name,asset in assets.items() if name.startswith('web/')))
