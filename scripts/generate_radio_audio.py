"""
Radio Static broadcasts, recorded with Kokoro TTS (Apache-2.0 model): each word-formation sentence
is read with the gap replaced by ~0.85 s of radio static, as ONE file, so phones play it in one go
(a chain of speech + Web Audio broke on iPhone: the static went silent and the end of the sentence never came).

Usage:
    npx tsx scripts/export_wf.ts /tmp/wf.json         # [{id, sentence}] with one ___ each
    python scripts/generate_radio_audio.py /path/to/model-dir /tmp/wf.json [id ...]

Writes public/audio/radio/<voice>/<id>.mp3 and src/content/radioTimings.json
({voice: {id: [static start, static end]}} in seconds) for the “early catch” and the dial.
"""
import json, re, subprocess, sys, tempfile
from pathlib import Path
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public/audio/radio'
TIMINGS = ROOT / 'src/content/radioTimings.json'
VOICES = {'us-f': ('af_heart', 'en-us'), 'us-m': ('am_puck', 'en-us'), 'gb-f': ('bf_emma', 'en-gb'), 'gb-m': ('bm_lewis', 'en-gb')}
SR = 24000
STATIC = 0.85
GAP = 0.12  # a breath of silence either side of the static

def trim(a: np.ndarray) -> np.ndarray:
    idx = np.where(np.abs(a) > 0.01)[0]
    if not len(idx):
        return a[:0]
    return a[max(0, idx[0] - int(SR * 0.02)): idx[-1] + int(SR * 0.06)]

def static(rng: np.random.Generator, ref: float) -> np.ndarray:
    n = int(SR * STATIC)
    x = rng.uniform(-1, 1, n)
    x = x * np.where(rng.random(n) < 0.003, 2.0, 0.6)          # crackle
    f = np.fft.rfft(x); fr = np.fft.rfftfreq(n, 1 / SR)
    f[(fr < 500) | (fr > 4500)] *= 0.08                          # radio band
    x = np.fft.irfft(f, n)
    x *= 1 + 0.35 * np.sin(np.linspace(0, 2 * np.pi * 7, n))     # a little warble
    env = np.ones(n); r = int(SR * 0.05)
    env[:r] = np.linspace(0, 1, r); env[-r:] = np.linspace(1, 0, r)
    x = x * env
    return (x / (np.sqrt(np.mean(x ** 2)) + 1e-9) * ref * 0.9).astype(np.float32)

def speakable(t: str) -> bool:
    return bool(re.search(r'[A-Za-z0-9]', t))

def main():
    model, src = Path(sys.argv[1]), Path(sys.argv[2])
    only = set(sys.argv[3:])
    items = json.loads(src.read_text())
    k = Kokoro(str(model / 'kokoro-v1.0.onnx'), str(model / 'voices-v1.0.bin'))
    timings = json.loads(TIMINGS.read_text()) if TIMINGS.exists() else {}
    rng = np.random.default_rng(7)
    for folder, (voice, lang) in VOICES.items():
        (OUT / folder).mkdir(parents=True, exist_ok=True)
        tv = timings.setdefault(folder, {})
        for it in items:
            dst = OUT / folder / f"{it['id']}.mp3"
            if (only and it['id'] not in only) or (not only and dst.exists() and it['id'] in tv):
                continue
            before, after = [s.strip() for s in it['sentence'].split('___')]
            a = trim(k.create(before, voice=voice, speed=0.92, lang=lang)[0]) if speakable(before) else np.zeros(0, np.float32)
            b = trim(k.create(after, voice=voice, speed=0.92, lang=lang)[0]) if speakable(after) else np.zeros(0, np.float32)
            speech = np.concatenate([a, b]) if len(a) + len(b) else np.ones(10, np.float32) * 0.1
            ref = float(np.sqrt(np.mean(speech ** 2)))
            sil = np.zeros(int(SR * GAP), np.float32)
            lead = np.zeros(int(SR * 0.15), np.float32)
            parts = [lead, a, sil] if len(a) else [lead]
            start = sum(len(p) for p in parts) / SR
            parts += [static(rng, ref)]
            end = sum(len(p) for p in parts) / SR
            parts += [sil, b, np.zeros(int(SR * 0.3), np.float32)] if len(b) else [np.zeros(int(SR * 0.3), np.float32)]
            with tempfile.NamedTemporaryFile(suffix='.wav') as tmp:
                sf.write(tmp.name, np.concatenate(parts), SR)
                # no silence trimming here: the timings above must stay exact
                subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp.name, '-af', 'loudnorm=I=-18',
                                '-ac', '1', '-ar', '24000', '-b:a', '40k', str(dst)], check=True)
            tv[it['id']] = [round(start, 2), round(end, 2)]
        TIMINGS.write_text(json.dumps(timings, separators=(',', ':'), sort_keys=True))
        print('done', folder, flush=True)

if __name__ == '__main__':
    main()
