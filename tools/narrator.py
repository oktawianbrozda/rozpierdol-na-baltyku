"""Nagrywa kwestie komentatora lokalnym, darmowym głosem Piper (bez klucza i bez sieci).

Model: vits-piper-pl_PL-darkman-medium z wydań k2-fsa/sherpa-onnx (tag tts-models),
zbiór nagrań na licencji CC0. Wymaga: pip install sherpa-onnx==1.12.40 soundfile, ffmpeg.

    python3 tools/narrator.py /ścieżka/do/modelu [--only hit_001 ...]
    python3 tools/audio.py --sync && python3 tools/cache.py
"""
import argparse
import json
import subprocess
import tempfile
from pathlib import Path

import sherpa_onnx
import soundfile

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('model', type=Path)
parser.add_argument('--only', nargs='*')
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
out = root / 'assets/audio/comments'

# Tempo mowy i wysokość głosu dla każdej sytuacji.
styles = {
    'miss': (1.0, 0.98), 'hit': (1.14, 1.09), 'sink': (1.12, 1.1),
    'streak_miss_5': (0.94, 0.9), 'streak_hit_3': (1.2, 1.14),
    'last_ship': (0.98, 0.94), 'idle': (0.96, 0.96),
    'victory': (1.1, 1.1), 'defeat_zero': (0.94, 0.92),
}
tts = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(
    vits=sherpa_onnx.OfflineTtsVitsModelConfig(
        model=str(next(args.model.glob('*.onnx'))),
        tokens=str(args.model / 'tokens.txt'),
        data_dir=str(args.model / 'espeak-ng-data'),
        noise_scale=0.75, noise_scale_w=0.9),
    num_threads=4)))
comments = json.loads((root / 'data/comments.json').read_text(encoding='utf-8'))
with tempfile.TemporaryDirectory() as tmp:
    wav = Path(tmp) / 'line.wav'
    for key, (tempo, pitch) in styles.items():
        for line in comments[key]:
            if args.only and line['id'] not in args.only:
                continue
            audio = tts.generate(line['text'], sid=0, speed=1.0)
            soundfile.write(wav, audio.samples, audio.sample_rate)
            rate = audio.sample_rate
            chain = (f'asetrate={int(rate * pitch)},aresample={rate},atempo={tempo / pitch:.4f},'
                     'loudnorm=I=-15:TP=-1.5:LRA=8')
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(wav), '-af', chain,
                            '-ar', '22050', '-ac', '1', '-b:a', '48k',
                            str(out / (line['id'] + '.mp3'))], check=True)
