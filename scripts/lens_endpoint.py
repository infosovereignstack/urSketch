"""Resolve Orraah's current diagnostic port, then verify the target ship."""
import json
import os
from pathlib import Path
import urllib.request

PUBLISHER = '~dister-dozzod-sarhut'
ORRAAH_CONFIG = Path.home() / 'Library/Application Support/orraah/orraah_ships.json'


def expected_ship():
    return os.environ.get('URSKETCH_EXPECT_SHIP', PUBLISHER)


def endpoint_for(ship, config_path=ORRAAH_CONFIG):
    explicit = os.environ.get('URSKETCH_LENS_URL')
    if explicit:
        return explicit
    ships = json.loads(config_path.read_text())
    record = next((s for s in ships if s.get('name', '').lstrip('~') == ship.lstrip('~')), None)
    if not record or record.get('status') != 'running':
        raise SystemExit(f'{ship} is not running in Orraah. Start it before continuing.')
    port = record.get('loopbackPort')
    if type(port) is not int or not 1 <= port <= 65535:
        raise SystemExit(f'Orraah has no valid diagnostic port for {ship}.')
    return f'http://127.0.0.1:{port}'


def verify_ship(endpoint, expected):
    request = urllib.request.Request(endpoint,
        data=json.dumps({'source': {'dojo': 'our'}, 'sink': {'stdout': None}}).encode(),
        headers={'Content-Type': 'application/json'})
    with urllib.request.urlopen(request, timeout=30) as response:
        actual = json.load(response).strip()
    if actual != expected:
        raise SystemExit(f'Refusing operation: expected {expected}, connected to {actual}')
