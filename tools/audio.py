"""Optional, offline helper. Only --generate contacts a paid speech API."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import urllib.request

root = Path(__file__).resolve().parents[1]
def read(name):
    return json.loads((root / 'data' / (name + '.json')).read_text(encoding='utf-8'))

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--generate', action='store_true', help='Wyślij wskazane teksty do OpenAI Audio API')
parser.add_argument('--limit', type=int, default=1, help='Maksymalna liczba nowych nagrań')
parser.add_argument('--sync', action='store_true', help='Zapisz listy istniejących plików MP3')
args = parser.parse_args()
lines = [line for k,deck in read('comments').items() if k != 'breaking_news' for line in deck]
ships = read('ships')
manifest = read('assets-manifest')

def audio(group, item):
    return root / manifest['paths'][group + 'Audio'] / (item['id'] + '.mp3')

if args.generate:
    key = os.environ.get('OPENAI_API_KEY')
    if not key:
        raise SystemExit('Ustaw OPENAI_API_KEY w lokalnym środowisku.')
    todo = [line for line in lines if not audio('comment', line).exists()]
    for line in todo[:max(0, args.limit)]:
        data = {
            'model': 'gpt-4o-mini-tts', 'voice': 'onyx', 'response_format': 'mp3',
            'instructions': 'Mów po polsku, nisko, jak doświadczony dowódca marynarki. Krótki, całkiem poważny meldunek, sucha ironia, wyraźne spółgłoski. Bez dopowiadania, tła i efektów radia.',
            'input': line['text']
        }
        req = urllib.request.Request('https://api.openai.com/v1/audio/speech',
            data=json.dumps(data).encode(),headers={'Content-Type':'application/json','Authorization':'Bearer '+key})
        target = audio('comment', line)
        target.parent.mkdir(exist_ok=True, parents=True)
        with urllib.request.urlopen(req,timeout=90) as response:
            buf = response.read()
        if len(buf)<256:
            raise SystemExit('Pusty wynik dla '+line['id'])
        target.write_bytes(buf)
        print(target.name)
for group, items in [('comment',lines),('ship',ships)]:
    ids=[i['id'] for i in items if audio(group,i).is_file() and audio(group,i).stat().st_size>0]
    print(group,len(ids),'/',len(items))
    manifest['available'+group.title()+'Audio']=ids
    manifest['useExternal'+group.title()+'Audio']=bool(ids)
if args.sync:
    revision=hashlib.sha256()
    size=0
    for name in sorted(manifest['availableCommentAudio']):
        data=audio('comment',{'id':name}).read_bytes()
        revision.update(name.encode())
        revision.update(data)
        size+=len(data)
    manifest['voiceRevision']=revision.hexdigest()[:14]
    manifest['voiceBytes']=size
    (root/'data/assets-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
