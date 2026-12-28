"""
Generate pronunciation files for the word cards with Kokoro TTS (Apache-2.0 model).

Usage (needs `pip install kokoro-onnx soundfile`, ffmpeg, and the model files
kokoro-v1.0.onnx + voices-v1.0.bin from github.com/thewh1teagle/kokoro-onnx releases):
    python scripts/generate_word_audio.py /path/to/model-dir [word-id ...]
    python scripts/generate_word_audio.py /path/to/model-dir --words dict.json   # [{id, en}] — the SCIO dictionary words

Writes public/audio/words/<voice>/<word-id>.mp3 for every word in src/content/words.json.
A card with two pieces (“threaten → threatening”, “although / even though”) is read piece by piece
with a short pause, so the words never run together. Existing files are kept unless ids are given.
"""
import json, re, subprocess, sys, tempfile
from pathlib import Path
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public/audio/words'
VOICES = {  # folder → (Kokoro voice, accent)
    'us-f': ('af_heart', 'en-us'),
    'us-m': ('am_puck', 'en-us'),
    'gb-f': ('bf_emma', 'en-gb'),
    'gb-m': ('bm_lewis', 'en-gb'),
}
PAUSE = 0.45

def parts(en: str) -> list[str]:
    """Same rule as spokenParts() in src/lib/speech.ts."""
    s = re.sub(r'\(([a-z ]+)\)', r' \1', en)   # “attribute (to)” → “attribute to”
    s = re.sub(r'\([^)]*\)', '', s)              # “(-ing)” and other notes are skipped
    s = re.sub(r'\bsth\b', 'something', s)
    s = re.sub(r'\bsb\b', 'somebody', s)
    return [re.sub(r'\s+', ' ', x).strip() for x in re.split(r'\s*(?:→|/|;)\s*', s) if x.strip()]

def main():
    model = Path(sys.argv[1])
    args = sys.argv[2:]
    k = Kokoro(str(model / 'kokoro-v1.0.onnx'), str(model / 'voices-v1.0.bin'))
    if args[:1] == ['--words']:
        words, only = json.loads(Path(args[1]).read_text()), set()
    else:
        only = set(args)
        words = [w for p in json.loads((ROOT / 'src/content/words.json').read_text()) for w in p['words']]
    for folder, (voice, lang) in VOICES.items():
        (OUT / folder).mkdir(parents=True, exist_ok=True)
        for w in words:
            dst = OUT / folder / f"{w['id']}.mp3"
            if (only and w['id'] not in only) or (not only and dst.exists()):
                continue
            chunks, sr = [], 24000
            for j, t in enumerate(parts(w['en'])):
                a, sr = k.create(t, voice=voice, speed=0.92, lang=lang)
                if j:
                    chunks.append(np.zeros(int(sr * PAUSE), dtype=np.float32))
                chunks.append(a)
            with tempfile.NamedTemporaryFile(suffix='.wav') as tmp:
                sf.write(tmp.name, np.concatenate(chunks), sr)
                subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp.name, '-af', 'silenceremove=start_periods=1:start_threshold=-50dB,loudnorm=I=-18',
                                '-ac', '1', '-ar', '24000', '-b:a', '48k', str(dst)], check=True)
        print('done', folder, flush=True)

if __name__ == '__main__':
    main()
