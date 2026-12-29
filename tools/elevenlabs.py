"""Write an offline TSV with missing Edmund lines. No credentials or paid requests."""
import csv
import json
from pathlib import Path
import sys

root = Path(__file__).resolve().parents[1]
database = json.loads((root / 'data/comments.json').read_text(encoding='utf-8'))
assets = json.loads((root / 'data/assets-manifest.json').read_text(encoding='utf-8'))
clips = root / assets['paths']['commentAudio']
direction = {
    'miss': ('sarcastic', 'sarcastic', 'sighs'),
    'hit': ('excited', 'excited', 'shouting'),
    'sink': ('shouting',), 'streak_miss_5': ('sighs',),
    'streak_hit_3': ('excited',), 'last_ship': ('nervous',),
    'idle': ('impatient',), 'defeat_zero': ('laughs',),
    'repeat': ('sarcastic',), 'var': ('sarcastic',),
    'couple': ('sarcastic', 'sarcastic', 'whispers'),
    'sabotage': ('surprised',), 'again': ('sighs',)
}
writer = csv.writer(sys.stdout, delimiter='\t', lineterminator='\n', quoting=csv.QUOTE_MINIMAL)
writer.writerow(['file', 'prompt'])
missing = 0
for category, lines in database.items():
    if category == 'breaking_news':
        continue
    tags = direction.get(category, ('excited',))
    for index, line in enumerate(lines):
        path = clips / (line['id'] + '.mp3')
        if path.is_file() and path.stat().st_size:
            continue
        writer.writerow([path.name, f"[{tags[index % len(tags)]}] {line['text']}"])
        missing += 1
print(f'Brakujące nagrania • {missing}', file=sys.stderr)
