#!/usr/bin/env python3
"""Import urSketch-owned files into its existing %ursketch desk through Hood/Clay.

--batch commits related files together, so clients never see half an update.
"""
import json
import os
import re
import sys
import urllib.request
from pathlib import Path
from release import VERSION_PARTS, ICON_DATA_URL, TILE_COLOR_HOON
from lens_endpoint import endpoint_for, expected_ship, verify_ship

ROOT = Path(__file__).resolve().parents[1] / 'desk'
DESK = os.environ.get('URSKETCH_DESK','ursketch')
if not re.fullmatch(r'[a-z][a-z0-9-]*',DESK):raise ValueError('Invalid destination desk')

def cord(text):
    # Bound all literals, including large Landscape tile data URLs.
    if len(text)>8192:
        return '(rap 3 ~['+' '.join(cord(text[i:i+8192]) for i in range(0,len(text),8192))+'])'
    return "'" + ''.join('\\%02x' % b if b in (10, 13, 39, 92) or b < 32 or b > 126 else chr(b) for b in text.encode()) + "'"

def change(name):
    remove = name.startswith('--remove=')
    if remove: name = name.split('=', 1)[1]
    path = ROOT / name
    mark = path.suffix[1:]
    parts = path.relative_to(ROOT).with_suffix('').parts
    destination = '/='+DESK+'=/' + '/'.join(part if re.fullmatch(r'[a-z][a-z0-9-]*',part) else '['+cord(part)+']' for part in parts) + '/' + mark
    if remove:
        return f'(fray:space:userlib {destination})'
    if mark == 'hoon':
        value = cord(path.read_text())
    elif mark == 'docket-0':
        # Native noun for the clauses in desk/desk.docket-0.
        version_noun = ' '.join(map(str, VERSION_PARTS))
        value = f"[%1 'urSketch' 'Draw, guess, and laugh together. Multiplayer drawing rooms hosted on Urbit ships.' {TILE_COLOR_HOON} [%site /apps/ursketch] [~ {cord(ICON_DATA_URL)}] [{version_noun}] '' 'Unspecified']"
    elif mark in ('mp3','mp4','jpg','png','ogg','wav','webm','svg','js','css'):
        data = path.read_bytes()
        chunks = []
        for start in range(0,len(data),512):
            chunk = data[start:start+512]
            number = chunk[::-1].hex().lstrip('0') or '0'
            first = len(number)%4 or 4
            number = number[:first]+''.join('.'+number[i:i+4] for i in range(first,len(number),4))
            chunks.append(f'[{len(chunk)} 0x{number}]')
        length = format(len(data),',').replace(',','.')
        value = f"[{length} (can 3 ~[{' '.join(chunks)}])]"
    else:
        value = path.read_text().strip()
    return f'(foal:space:userlib {destination} [%{mark} !>({value})])'

def send(names):
    changes = [change(name) for name in names]
    combined = changes[-1]
    for item in reversed(changes[:-1]):
        combined = f'(furl:space:userlib {item} {combined})'
    command = f'+hood/pass [%c %info {combined}]'
    payload = {'source': {'dojo': command}, 'sink': {'app': 'hood'}}
    request = urllib.request.Request(endpoint_for(expected_ship()),
        data=json.dumps(payload).encode(), headers={'Content-Type': 'application/json'})
    with urllib.request.urlopen(request, timeout=int(os.environ.get('URSKETCH_IMPORT_TIMEOUT','300'))) as response:
        result = json.load(response)
    print(', '.join(names) + ': ' + str(result).strip(), flush=True)
    if str(result).strip() != '>=':
        raise SystemExit('Clay did not acknowledge the import.')

if __name__ == '__main__':
    arguments = sys.argv[1:]
    batch = '--batch' in arguments
    names = [name for name in arguments if name != '--batch']
    if not names:
        raise SystemExit('Specify urSketch desk source files to import.')
    verify_ship(endpoint_for(expected_ship()), expected_ship())
    if batch:
        send(names)
    else:
        for name in names:
            send([name])
