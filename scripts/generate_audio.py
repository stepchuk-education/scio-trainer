"""
Generate listening audio from src/content/listening.json with Piper TTS.

Usage (needs `pip install piper-tts`, ffmpeg and the voice models in VOICES_DIR):
    python scripts/generate_audio.py /path/to/voices [item-id ...]

Voices (licences allow use in a commercial school):
  en_GB-cori-high                     – public domain (LibriVox)
  en_GB-jenny_dioco-medium            – “Jenny (Dioco)”, commercial use permitted
  en_GB-northern_english_male-medium  – CC BY-SA 4.0 (OpenSLR 83)
  en_GB-vctk-medium                   – CC BY 4.0 (VCTK corpus)
"""
import json, subprocess, sys, wave, os, tempfile, random
from pathlib import Path
from piper import PiperVoice, SynthesisConfig

ROOT = Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / 'src/content/listening.json').read_text())
OUT = ROOT / 'public/audio'
VOICES_DIR = Path(sys.argv[1])
ONLY = set(sys.argv[2:])

cache: dict[str, PiperVoice] = {}
def voice(model: str) -> PiperVoice:
    if model not in cache:
        cache[model] = PiperVoice.load(str(VOICES_DIR / f'{model}.onnx'))
    return cache[model]

def synth(code: str, text: str) -> tuple[bytes, int]:
    v = DATA['voices'][code]
    pv = voice(v['model'])
    sid = None
    if 'speaker' in v:
        sid = pv.config.speaker_id_map[v['speaker']]
    # slightly slower than default, closer to exam recordings
    cfg = SynthesisConfig(speaker_id=sid, length_scale=1.06, noise_scale=0.6, noise_w_scale=0.8)
    pcm = b''.join(chunk.audio_int16_bytes for chunk in pv.synthesize(text, syn_config=cfg))
    return pcm, pv.config.sample_rate

TARGET_SR = 22050
def resample(pcm: bytes, sr: int) -> bytes:
    if sr == TARGET_SR: return pcm
    p = subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 's16le', '-ar', str(sr), '-ac', '1', '-i', '-', '-f', 's16le', '-ar', str(TARGET_SR), '-'],
                       input=pcm, capture_output=True, check=True)
    return p.stdout

def silence(sec: float) -> bytes:
    return b'\x00\x00' * int(TARGET_SR * sec)

OUT.mkdir(parents=True, exist_ok=True)
for item in DATA['items']:
    if ONLY and item['id'] not in ONLY: continue
    audio = silence(0.6)
    prev = None
    for code, text in item['lines']:
        pcm, sr = synth(code, text)
        if prev is not None:
            audio += silence(0.55 if code != prev else 0.35)
        audio += resample(pcm, sr)
        prev = code
    audio += silence(0.8)
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as f:
        w = wave.open(f.name, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(TARGET_SR); w.writeframes(audio); w.close()
        dst = OUT / f"{item['id']}.mp3"
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', f.name, '-ac', '1', '-codec:a', 'libmp3lame', '-b:a', '48k', str(dst)], check=True)
        os.unlink(f.name)
    secs = len(audio) / 2 / TARGET_SR
    print(f"{item['id']}: {secs:.0f}s → {dst.stat().st_size // 1024} KB")
