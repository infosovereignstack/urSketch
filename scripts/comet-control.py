#!/usr/bin/env python3
"""Local Urbit Lens helper. Orraah ports are resolved dynamically and identity is verified."""
import json
import os
import sys
import urllib.request
from lens_endpoint import endpoint_for, expected_ship, verify_ship

mode, value = sys.argv[1:3]
endpoint = endpoint_for(expected_ship())
verify_ship(endpoint, expected_ship())
source = {'clay' if mode == 'read' else 'dojo': value}
request = urllib.request.Request(endpoint,
    data=json.dumps({'source': source, 'sink': {'app': mode} if mode in ('hood', 'treaty', 'docket') else {'stdout': None}}).encode(),
    headers={'Content-Type': 'application/json'})
with urllib.request.urlopen(request, timeout=60) as response:
    result = json.load(response)
if mode == 'read':
    number = int(result.strip().replace('.', ''))
    print(number.to_bytes((number.bit_length()+7)//8, 'little').decode(), end='')
else:
    print(result)
