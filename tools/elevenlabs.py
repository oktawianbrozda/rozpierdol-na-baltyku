"""Nagrywa komentatora przez ElevenLabs (model v3). Uruchom na swoim komputerze.

    ELEVENLABS_API_KEY=... python3 tools/elevenlabs.py ID_GŁOSU            # próbka 10 kwestii
    ELEVENLABS_API_KEY=... python3 tools/elevenlabs.py ID_GŁOSU --all      # wszystkie 280
    python3 tools/audio.py --sync && python3 tools/cache.py

Każde uruchomienie zużywa płatne lub darmowe kredyty konta. Klucza nie zapisuj w repo.
"""
import argparse
import json
import os
import urllib.request
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('voice')
parser.add_argument('--all', action='store_true')
args = parser.parse_args()
key = os.environ.get('ELEVENLABS_API_KEY') or parser.error('Ustaw ELEVENLABS_API_KEY.')
root = Path(__file__).resolve().parents[1]
comments = json.loads((root / 'data/comments.json').read_text(encoding='utf-8'))
# Wskazówki aktorskie czytane przez v3, nie są wypowiadane.
tags = {
    'miss': '[sarcastic]', 'hit': '[excited][shouting]', 'sink': '[shouting]',
    'streak_miss_5': '[sighs][sarcastic]', 'streak_hit_3': '[shouting][laughs]',
    'last_ship': '[nervous]', 'idle': '[impatient]', 'victory': '[shouting][excited]',
    'defeat_zero': '[laughs]',
}
out = root / 'assets/audio/comments'
# Próbka nadpisuje po jednej, dwóch kwestiach z kategorii; --all nagrywa komplet.
todo = [(k, line) for k in tags for line in (comments[k] if args.all else comments[k][:2 if k == 'hit' else 1])]
done = root / 'tools/.elevenlabs-done'
ready = set(done.read_text().split()) if done.exists() else set()
for kind, line in todo:
    if line['id'] in ready:
        continue
    request = urllib.request.Request(
        f'https://api.elevenlabs.io/v1/text-to-speech/{args.voice}?output_format=mp3_44100_64',
        data=json.dumps({'model_id': 'eleven_v3', 'text': tags[kind] + ' ' + line['text']}).encode(),
        headers={'xi-api-key': key, 'Content-Type': 'application/json'})
    with urllib.request.urlopen(request, timeout=120) as response:
        (out / (line['id'] + '.mp3')).write_bytes(response.read())
    with done.open('a') as log:
        log.write(line['id'] + '\n')
    print(line['id'], line['text'])
