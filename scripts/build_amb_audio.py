#!/usr/bin/env python3
"""
build_amb_audio.py - Download real CC0/PD/CC-BY/CC-BY-SA field recordings from Wikimedia Commons,
process them with numpy/scipy/ffmpeg into seamless ambient loops and situational SFX MP3s.

Outputs:
  public/audio/amb/*.mp3  (12 new seamless loops; preserves rain.mp3)
  public/audio/sfx/*.mp3  (4 situational one-shot SFX)
Cache:
  C:/Users/Episode/.gemini/antigravity/brain/d14edc21-b52a-451b-8d9e-07edf28f27a3/scratch/audio_src
"""

import json
import os
import re
import subprocess
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

import imageio_ffmpeg
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfiltfilt, correlate

ROOT = Path(__file__).resolve().parent.parent
AMB_OUT = ROOT / "public" / "audio" / "amb"
SFX_OUT = ROOT / "public" / "audio" / "sfx"
CACHE_DIR = Path(
    r"C:\Users\Episode\.gemini\antigravity\brain\d14edc21-b52a-451b-8d9e-07edf28f27a3\scratch\audio_src"
)
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
SR = 44100
UA = "HifuuDesktopAudioBuilder/1.0 (https://github.com/hifuu-desktop)"

SOURCE_FILES = {
    "train_227": "File:JR West 227-0 Mihara-Itozaki.ogg",
    "train_223": "File:223 series train recording.ogg",
    "train_209": "File:JR東日本209系1000番台(豊田⇒日野).ogg",
    "forest_wind": "File:Wind in forest (Gravity Sound).wav",
    "leaves_wind": "File:Leaves in the wind (Gravity Sound).wav",
    "outside_wind": "File:Wind outside atmosphere (Gravity Sound).wav",
    "cave": "File:Hr3-caves.ogg",
    "drip": "File:Drip (Gravity Sound).wav",
    "river": "File:Shallow small river with stony riverbed.ogg",
    "clock": "File:LA2 kitchen clock.ogg",
    "ac_hum1": "File:Air conditioner hum (Gravity Sound).wav",
    "ac_hum2": "File:Air conditioner hum 2 (Gravity Sound).wav",
    "mains_60": "File:Mains hum 60 Hz.ogg",
    "fridge": "File:Inside of refrigerator.ogg",
    "room_atmo": "File:Atmo – Gewächshaus, Raum.mp3",
    "walk_gravel": "File:Walk on Gravel (Gravity Sound).mp3",
    "footstep_gravel": "File:Footstep on Gravel (Gravity Sound).mp3",
    "shutter": "File:Canon T50 shutter noise.ogg",
    "windchime": "File:Windchime.ogg",
}


def db_to_lin(db: float) -> float:
    return 10.0 ** (db / 20.0)


def lin_to_db(x: float) -> float:
    return 20.0 * np.log10(max(float(x), 1e-12))


def fetch_metadata_batch(titles: list[str]) -> dict:
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(
        {
            "action": "query",
            "format": "json",
            "titles": "|".join(titles),
            "prop": "videoinfo",
            "viprop": "url|size|mime|extmetadata|derivatives",
        }
    )
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=25) as r:
        data = json.loads(r.read().decode("utf-8"))
    pages = {}
    for p in data.get("query", {}).get("pages", {}).values():
        title = p.get("title")
        ii = (p.get("videoinfo") or [{}])[0]
        if not ii.get("url"):
            continue
        em = ii.get("extmetadata") or {}
        lic = (em.get("LicenseShortName") or {}).get("value", "?")
        art = re.sub(r"<[^>]+>", "", (em.get("Artist") or {}).get("value", "?")).strip()
        art = re.sub(r"\s+", " ", art)[:120]
        desc_url = ii.get("descriptionurl", "")
        orig_url = ii["url"]
        orig_size = int(ii.get("size", 0) or 0)
        dl_url = orig_url
        dl_size = orig_size
        # For large uncompressed WAV/FLAC files, prefer Wikimedia's official Vorbis OGG or MP3 transcode
        if orig_size > 2_000_000 and str(ii.get("mime", "")).lower() in ("audio/wav", "audio/x-wav", "audio/flac", "audio/x-flac"):
            derivs = ii.get("derivatives") or []
            ogg_d = next((d for d in derivs if d.get("transcodekey") == "ogg" and d.get("src")), None)
            mp3_d = next((d for d in derivs if d.get("transcodekey") == "mp3" and d.get("src")), None)
            pick = ogg_d or mp3_d
            if pick:
                dl_url = pick["src"]
                dl_size = 0  # transcoded size differs from original
        pages[title] = {
            "title": title,
            "url": dl_url,
            "orig_url": orig_url,
            "size": dl_size,
            "orig_size": orig_size,
            "mime": ii.get("mime", ""),
            "license": lic,
            "artist": art,
            "desc_url": desc_url,
        }
    return pages


def download_source(key: str, meta: dict) -> Path:
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    ext = Path(urllib.parse.urlparse(meta["url"]).path).suffix or ".bin"
    dest = CACHE_DIR / f"{key}{ext}"
    expected_size = int(meta.get("size") or 0)
    if dest.exists() and dest.stat().st_size > 1000 and (expected_size == 0 or dest.stat().st_size >= expected_size * 0.99):
        print(f"  [CACHE] {key}: {dest.name} ({dest.stat().st_size} bytes)")
        return dest
    part = CACHE_DIR / f"{key}{ext}.part"
    print(f"  [DL] {key} <- {meta['title']} ({expected_size} bytes) ...")
    for attempt in range(8):
        try:
            have = part.stat().st_size if part.exists() else 0
            headers = {"User-Agent": UA, "Connection": "close"}
            if have > 0 and expected_size > 0 and have < expected_size:
                headers["Range"] = f"bytes={have}-"
            req = urllib.request.Request(meta["url"], headers=headers)
            with urllib.request.urlopen(req, timeout=120) as resp:
                mode = "ab" if resp.status == 206 and have > 0 else "wb"
                if mode == "wb":
                    have = 0
                with open(part, mode) as f:
                    while True:
                        chunk = resp.read(262144)
                        if not chunk:
                            break
                        f.write(chunk)
                        have += len(chunk)
            if expected_size > 0 and have < expected_size:
                raise RuntimeError(f"Short read: {have}/{expected_size} bytes")
            if have < 1000:
                raise RuntimeError(f"Downloaded payload too small ({have} bytes)")
            part.replace(dest)
            time.sleep(0.6)
            return dest
        except Exception as e:
            cur = part.stat().st_size if part.exists() else 0
            print(f"    Retry {attempt+1}/8 (at {cur}/{expected_size} bytes): {e}")
            time.sleep(min(8.0, 1.5 + attempt * 1.0))
    raise RuntimeError(f"Failed to download {key}: {meta['title']}")


def decode_to_array(src_path: Path, max_seconds: float | None = None) -> np.ndarray:
    """Decode any audio file to stereo float32 numpy array (N, 2) at SR=44100."""
    tmp_wav = CACHE_DIR / f"_dec_{src_path.stem}.wav"
    cmd = [FFMPEG, "-y", "-hide_banner", "-loglevel", "error", "-i", str(src_path)]
    if max_seconds is not None:
        cmd += ["-t", str(max_seconds)]
    cmd += ["-ac", "2", "-ar", str(SR), "-sample_fmt", "s16", str(tmp_wav)]
    subprocess.run(cmd, check=True)
    sr, data = wavfile.read(str(tmp_wav))
    try:
        tmp_wav.unlink()
    except OSError:
        pass
    assert sr == SR
    arr = data.astype(np.float32) / 32768.0
    if arr.ndim == 1:
        arr = np.stack([arr, arr], axis=1)
    return arr


def encode_mp3(arr: np.ndarray, out_path: Path, bitrate: str = "128k") -> dict:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    clipped = np.clip(arr, -0.98, 0.98)
    pcm = (clipped * 32767.0).astype(np.int16)
    tmp_wav = CACHE_DIR / f"_enc_{out_path.stem}.wav"
    wavfile.write(str(tmp_wav), SR, pcm)
    cmd = [
        FFMPEG,
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
        "-i",
        str(tmp_wav),
        "-codec:a",
        "libmp3lame",
        "-b:a",
        bitrate,
        "-ac",
        "2",
        "-ar",
        str(SR),
        "-write_xing",
        "1",
        str(out_path),
    ]
    subprocess.run(cmd, check=True)
    try:
        tmp_wav.unlink()
    except OSError:
        pass
    rms = float(np.sqrt(np.mean(clipped ** 2)))
    peak = float(np.max(np.abs(clipped)))
    return {
        "file": str(out_path.relative_to(ROOT)).replace("\\", "/"),
        "dur_s": round(len(clipped) / SR, 2),
        "bytes": out_path.stat().st_size,
        "rms_db": round(lin_to_db(rms), 1),
        "peak_db": round(lin_to_db(peak), 1),
    }


def apply_eq(arr: np.ndarray, hp_hz: float | None = None, lp_hz: float | None = None, bp_hz: tuple[float, float] | None = None) -> np.ndarray:
    out = arr.astype(np.float64, copy=True)
    nyq = SR / 2.0
    if bp_hz is not None:
        lo, hi = max(15.0, bp_hz[0]) / nyq, min(nyq - 100.0, bp_hz[1]) / nyq
        sos = butter(3, [lo, hi], btype="bandpass", output="sos")
        out = sosfiltfilt(sos, out, axis=0)
    else:
        if hp_hz is not None and hp_hz > 5:
            sos = butter(3, hp_hz / nyq, btype="highpass", output="sos")
            out = sosfiltfilt(sos, out, axis=0)
        if lp_hz is not None and lp_hz < nyq - 100:
            sos = butter(4, lp_hz / nyq, btype="lowpass", output="sos")
            out = sosfiltfilt(sos, out, axis=0)
    # Remove tiny DC offset
    out -= np.mean(out, axis=0, keepdims=True)
    return out.astype(np.float32)


def normalize_rms_peak(arr: np.ndarray, target_rms_db: float = -19.5, max_peak_db: float = -2.2) -> np.ndarray:
    rms = float(np.sqrt(np.mean(arr ** 2)))
    if rms < 1e-6:
        return arr
    gain = db_to_lin(target_rms_db) / rms
    peak_after = float(np.max(np.abs(arr))) * gain
    max_peak = db_to_lin(max_peak_db)
    if peak_after > max_peak:
        gain *= max_peak / peak_after
    return (arr * gain).astype(np.float32)


def normalize_peak(arr: np.ndarray, target_peak_db: float = -2.5) -> np.ndarray:
    peak = float(np.max(np.abs(arr)))
    if peak < 1e-6:
        return arr
    return (arr * (db_to_lin(target_peak_db) / peak)).astype(np.float32)


def equal_power_loop(arr: np.ndarray, xfade_s: float = 2.5) -> np.ndarray:
    """Create a seamless equal-power crossfaded loop of length len(arr) - xfade_n."""
    xf = int(round(xfade_s * SR))
    if xf <= 0 or len(arr) <= xf * 2:
        return arr
    theta = np.linspace(0.0, np.pi * 0.5, xf, dtype=np.float32)[:, None]
    fade_in = np.sin(theta)
    fade_out = np.cos(theta)
    tail = arr[-xf:]
    head = arr[:xf]
    body = arr[xf:-xf]
    seam = tail * fade_out + head * fade_in
    return np.concatenate([seam, body], axis=0)


def fade_edges(arr: np.ndarray, fade_in_s: float = 0.05, fade_out_s: float = 0.15) -> np.ndarray:
    out = arr.copy()
    fi = min(len(out) // 3, int(round(fade_in_s * SR)))
    fo = min(len(out) // 3, int(round(fade_out_s * SR)))
    if fi > 0:
        w = np.sin(np.linspace(0, np.pi * 0.5, fi, dtype=np.float32))[:, None]
        out[:fi] *= w
    if fo > 0:
        w = np.cos(np.linspace(0, np.pi * 0.5, fo, dtype=np.float32))[:, None]
        out[-fo:] *= w
    return out


def pad_or_tile_loop(arr: np.ndarray, min_s: float, xfade_s: float = 2.0) -> np.ndarray:
    target_n = int(round(min_s * SR))
    if len(arr) >= target_n:
        return arr
    cur = arr.copy()
    xf = min(int(round(xfade_s * SR)), len(arr) // 3)
    theta = np.linspace(0.0, np.pi * 0.5, xf, dtype=np.float32)[:, None]
    while len(cur) < target_n:
        overlap = cur[-xf:] * np.cos(theta) + arr[:xf] * np.sin(theta)
        cur = np.concatenate([cur[:-xf], overlap, arr[xf:]], axis=0)
    return cur


def score_steady_window(mono: np.ndarray, win_s: float = 30.5, hop_s: float = 2.0, prefer_rail: bool = False) -> tuple[int, float, dict]:
    """Find the most steady cruise segment with low high-frequency screech/announcement spikes."""
    win_n = int(round(win_s * SR))
    hop_n = int(round(hop_s * SR))
    if len(mono) <= win_n:
        return 0, 0.0, {"full": True}

    # Skip first 12s & last 12s if long enough (avoid station announcements, acceleration, braking)
    margin = int(12 * SR) if len(mono) > win_n + 26 * SR else int(min(len(mono) - win_n, 4 * SR) * 0.5)
    start_min = max(0, margin)
    start_max = max(start_min, len(mono) - win_n - margin)

    # Precompute 0.5s frame RMS and spectral ratios
    best = (start_min, -1e9, {})
    for st in range(start_min, start_max + 1, hop_n):
        seg = mono[st : st + win_n]
        # 2s sub-frames RMS stability
        sf = int(2.0 * SR)
        n_sf = len(seg) // sf
        sub_rms = np.array([np.sqrt(np.mean(seg[i * sf : (i + 1) * sf] ** 2)) for i in range(n_sf)])
        mean_rms = float(np.mean(sub_rms))
        if mean_rms < 1e-4:
            continue
        cv = float(np.std(sub_rms) / mean_rms)  # lower is steadier

        # Spectral energy check using Welch-like averaged FFT on 4 slices
        spec_n = 16384
        freqs = np.fft.rfftfreq(spec_n, 1.0 / SR)
        psd = np.zeros_like(freqs)
        for j in range(0, len(seg) - spec_n, max(spec_n, len(seg) // 8)):
            chunk = seg[j : j + spec_n] * np.hanning(spec_n)
            psd += np.abs(np.fft.rfft(chunk)) ** 2
        total_e = float(np.sum(psd)) + 1e-12
        low_mid_e = float(np.sum(psd[(freqs >= 60) & (freqs <= 600)])) / total_e
        speech_e = float(np.sum(psd[(freqs >= 800) & (freqs <= 2500)])) / total_e
        screech_e = float(np.sum(psd[freqs > 2800])) / total_e
        crest = float(np.max(np.abs(seg)) / mean_rms)

        if prefer_rail:
            # Train cruise: strong 60-600Hz rumble, low speech/screech, gentle rhythmic peaks
            rhythm_bonus = 0.0
            # Check envelope fluctuation around 0.25-3.5 Hz (rail joint clacks)
            env_step = int(0.02 * SR)
            env = np.sqrt(np.mean(seg[: (len(seg) // env_step) * env_step].reshape(-1, env_step) ** 2, axis=1))
            env_cv = float(np.std(env) / (np.mean(env) + 1e-9))
            rhythm_bonus = min(env_cv, 0.7) * 0.4
            score = (low_mid_e * 2.5) - (screech_e * 4.5) - (speech_e * 1.4) - (cv * 1.6) - max(0, crest - 9.0) * 0.1 + rhythm_bonus
        else:
            score = -cv * 2.2 - screech_e * 3.0 - max(0, crest - 10.0) * 0.08 + low_mid_e * 0.6

        if score > best[1]:
            best = (
                st,
                score,
                {
                    "start_s": round(st / SR, 1),
                    "rms_db": round(lin_to_db(mean_rms), 1),
                    "cv": round(cv, 3),
                    "low_mid": round(low_mid_e, 3),
                    "speech": round(speech_e, 3),
                    "screech": round(screech_e, 3),
                },
            )
    return best


def pick_best_train(sources: dict[str, Path]) -> tuple[str, np.ndarray, dict]:
    candidates = []
    for k in ["train_227", "train_223", "train_209"]:
        arr = decode_to_array(sources[k])
        mono = np.mean(arr, axis=1)
        win_s = min(30.5, max(20.0, len(arr) / SR - 4.0))
        st, score, info = score_steady_window(mono, win_s=win_s, hop_s=2.0, prefer_rail=True)
        seg = arr[st : st + int(round(win_s * SR))]
        candidates.append((score, k, seg, info))
        print(f"    Train candidate {k}: score={score:.3f}, dur={len(arr)/SR:.1f}s, {info}")
    candidates.sort(key=lambda x: x[0], reverse=True)
    _, best_k, best_seg, best_info = candidates[0]
    return best_k, best_seg, best_info


def detect_clock_period(mono: np.ndarray) -> float:
    """Detect tick/tock period T in seconds using onset envelope autocorrelation."""
    # Bandpass around 1kHz-5kHz to isolate mechanical clock ticks
    nyq = SR / 2.0
    sos = butter(3, [900.0 / nyq, 5500.0 / nyq], btype="bandpass", output="sos")
    hp = sosfiltfilt(sos, mono.astype(np.float64))
    step = int(0.005 * SR)  # 5ms envelope
    n_frames = len(hp) // step
    env = np.sqrt(np.mean(hp[: n_frames * step].reshape(n_frames, step) ** 2, axis=1))
    env = np.maximum(0.0, env - np.median(env))
    env -= np.mean(env)
    ac = correlate(env, env, mode="full")[len(env) - 1 :]
    if ac[0] <= 0:
        return 1.0
    ac /= ac[0]
    # Search for full tick-tock cycle between 0.85s and 2.2s first (handles asymmetric tick/tock!)
    fps = SR / step
    lo = int(0.85 * fps)
    hi = min(len(ac) - 1, int(2.2 * fps))
    peak_idx = lo + int(np.argmax(ac[lo:hi]))
    peak_val = float(ac[peak_idx])
    period_s = peak_idx / fps
    # Also check ~0.5s vs ~1.0s
    if peak_val < 0.12:
        lo2 = int(0.42 * fps)
        hi2 = min(len(ac) - 1, int(0.62 * fps))
        peak2 = lo2 + int(np.argmax(ac[lo2:hi2]))
        if ac[peak2] > peak_val:
            period_s = (peak2 / fps) * 2.0
    print(f"    Clock period detected: {period_s:.4f}s (ac={peak_val:.3f})")
    return period_s


def add_simple_reverb(mono: np.ndarray, decay_s: float = 1.4, wet: float = 0.55) -> np.ndarray:
    """Sparse stone-chamber reflection reverb."""
    ir_n = int(round(decay_s * SR))
    t = np.arange(ir_n, dtype=np.float32) / SR
    rng = np.random.default_rng(317)
    noise = rng.standard_normal(ir_n).astype(np.float32)
    ir = noise * np.exp(-t * (4.2 / decay_s))
    # Early stone reflections
    for delay_ms, gain in [(42, 0.35), (89, 0.25), (147, 0.18), (233, 0.12)]:
        idx = int(delay_ms * 0.001 * SR)
        if idx < ir_n:
            ir[idx] += gain
    ir[0] += 0.2
    ir = apply_eq(ir[:, None], hp_hz=180, lp_hz=2800)[:, 0]
    ir /= np.max(np.abs(ir)) + 1e-9
    from scipy.signal import fftconvolve
    rev = fftconvolve(mono, ir, mode="full")[: len(mono) + ir_n]
    out = np.zeros_like(rev)
    out[: len(mono)] += mono * (1.0 - wet * 0.4)
    out += rev * (wet / (np.max(np.abs(rev)) + 1e-9) * (np.max(np.abs(mono)) + 1e-9))
    return out.astype(np.float32)


def extract_drip_hits(drip_arr: np.ndarray, count: int = 4) -> list[np.ndarray]:
    mono = np.mean(drip_arr, axis=1)
    step = int(0.01 * SR)
    n = len(mono) // step
    env = np.sqrt(np.mean(mono[: n * step].reshape(n, step) ** 2, axis=1))
    thr = float(np.max(env)) * 0.32
    hits = []
    i = 0
    while i < n and len(hits) < count:
        if env[i] >= thr:
            st = max(0, (i - 3) * step)
            ed = min(len(mono), (i + 55) * step)
            hit = mono[st:ed].copy()
            hit = fade_edges(hit[:, None], 0.008, 0.18)[:, 0]
            hit = add_simple_reverb(hit, decay_s=1.2, wet=0.6)
            hit = hit / (np.max(np.abs(hit)) + 1e-9)
            hits.append(hit)
            i += 90  # skip ~0.9s
        else:
            i += 1
    return hits


def mix_at(dst: np.ndarray, src: np.ndarray, start_s: float, gain: float = 1.0, pan: float = 0.0):
    st = int(round(start_s * SR))
    if st < 0 or st >= len(dst):
        return
    n = min(len(src), len(dst) - st)
    gl = gain * np.cos((pan + 1.0) * np.pi * 0.25)
    gr = gain * np.sin((pan + 1.0) * np.pi * 0.25)
    if src.ndim == 1:
        dst[st : st + n, 0] += src[:n] * gl
        dst[st : st + n, 1] += src[:n] * gr
    else:
        dst[st : st + n] += src[:n] * gain


def main():
    AMB_OUT.mkdir(parents=True, exist_ok=True)
    SFX_OUT.mkdir(parents=True, exist_ok=True)
    CACHE_DIR.mkdir(parents=True, exist_ok=True)

    print("1) Fetching Wikimedia Commons metadata...")
    all_titles = list(SOURCE_FILES.values())
    meta_map = {}
    for i in range(0, len(all_titles), 10):
        batch = all_titles[i : i + 10]
        meta_map.update(fetch_metadata_batch(batch))
        time.sleep(0.6)

    missing = [k for k, t in SOURCE_FILES.items() if t not in meta_map]
    if missing:
        print(f"ERROR: Missing metadata for: {missing}")
        for k in missing:
            print(f"  {k}: {SOURCE_FILES[k]}")
        sys.exit(1)

    print("\n2) Downloading/verifying cached sources...")
    sources: dict[str, Path] = {}
    for k, title in SOURCE_FILES.items():
        sources[k] = download_source(k, meta_map[title])

    print("\n3) Building ambient loops & situational SFX...")
    report = []

    # 1. train_rail.mp3
    print("  -> train_rail.mp3")
    best_train_k, train_seg, train_info = pick_best_train(sources)
    print(f"    Selected train source: {best_train_k} ({SOURCE_FILES[best_train_k]})")
    train_proc = apply_eq(train_seg, hp_hz=38, lp_hz=4500)
    train_loop = equal_power_loop(train_proc, xfade_s=2.5)
    train_loop = normalize_rms_peak(train_loop, target_rms_db=-18.5, max_peak_db=-2.0)
    report.append(encode_mp3(train_loop, AMB_OUT / "train_rail.mp3"))

    # 2. forest_wind.mp3 (use clean steady 20s-50.5s section, avoiding the small spike at 19s)
    print("  -> forest_wind.mp3")
    fw = decode_to_array(sources["forest_wind"])
    fw_clean_start = int(20.0 * SR)
    fw_clean_end = min(len(fw), int(50.5 * SR))
    fw_seg = fw[fw_clean_start:fw_clean_end]
    fw_seg = apply_eq(fw_seg, hp_hz=45, lp_hz=6000)
    fw_loop = equal_power_loop(pad_or_tile_loop(fw_seg, 30.5), xfade_s=2.5)
    fw_loop = normalize_rms_peak(fw_loop, target_rms_db=-19.5, max_peak_db=-2.5)
    report.append(encode_mp3(fw_loop, AMB_OUT / "forest_wind.mp3"))

    # 3. temple_wind.mp3
    print("  -> temple_wind.mp3")
    lw = decode_to_array(sources["leaves_wind"])
    st, _, info = score_steady_window(np.mean(lw, axis=1), win_s=min(30.5, len(lw) / SR - 2.0))
    print(f"    temple_wind window: {info}")
    lw_seg = lw[st : st + int(min(30.5 * SR, len(lw) - st))]
    lw_seg = apply_eq(lw_seg, hp_hz=55, lp_hz=4200)
    lw_loop = equal_power_loop(pad_or_tile_loop(lw_seg, 30.5), xfade_s=2.5)
    lw_loop = normalize_rms_peak(lw_loop, target_rms_db=-20.0, max_peak_db=-2.5)
    report.append(encode_mp3(lw_loop, AMB_OUT / "temple_wind.mp3"))

    # 4. rooftop_wind.mp3 (combine clean outside_wind 2.0-7.8s with steady high-wind tail of forest_wind 35-50.5s)
    print("  -> rooftop_wind.mp3")
    ow_full = decode_to_array(sources["outside_wind"])
    ow = ow_full[int(2.0 * SR) : int(7.8 * SR)]
    fw_high = fw[int(35.0 * SR) : min(len(fw), int(50.5 * SR))]
    ow_proc = apply_eq(ow, hp_hz=60, lp_hz=4800)
    ow_bed = normalize_rms_peak(pad_or_tile_loop(ow_proc, 28.5, xfade_s=2.0)[: int(28.5 * SR)], target_rms_db=-20.5, max_peak_db=-4.0)
    fw_high_bed = normalize_rms_peak(
        apply_eq(pad_or_tile_loop(fw_high, 28.5, xfade_s=2.0)[: int(28.5 * SR)], hp_hz=90, lp_hz=3600),
        target_rms_db=-23.5,
        max_peak_db=-6.0,
    )
    ow_loop = equal_power_loop(ow_bed * 0.72 + fw_high_bed * 0.65, xfade_s=2.5)
    ow_loop = normalize_rms_peak(ow_loop, target_rms_db=-19.5, max_peak_db=-2.5)
    report.append(encode_mp3(ow_loop, AMB_OUT / "rooftop_wind.mp3"))

    # 5. cave_drip.mp3
    print("  -> cave_drip.mp3")
    cv = decode_to_array(sources["cave"])
    st, _, info = score_steady_window(np.mean(cv, axis=1), win_s=min(32.5, len(cv) / SR - 2.0))
    print(f"    cave window: {info}")
    cv_seg = cv[st : st + int(min(32.5 * SR, len(cv) - st))]
    cv_seg = apply_eq(cv_seg, hp_hz=35, lp_hz=4600)
    # Mix 4 subtle reverberant real water drips from Drip (Gravity Sound)
    drip_raw = decode_to_array(sources["drip"], max_seconds=30.0)
    hits = extract_drip_hits(drip_raw, count=4)
    if hits:
        drip_gain = float(np.sqrt(np.mean(cv_seg ** 2))) * db_to_lin(7.0)  # audible yet sparse
        positions = [3.8, 10.6, 18.2, 25.4]
        pans = [-0.35, 0.25, -0.15, 0.4]
        for idx, pos in enumerate(positions):
            if pos + 2.0 < len(cv_seg) / SR:
                mix_at(cv_seg, hits[idx % len(hits)], pos, gain=drip_gain, pan=pans[idx % len(pans)])
        print(f"    Mixed {len(hits)} real stone-reverb water drips into cave_drip")
    cv_loop = equal_power_loop(cv_seg, xfade_s=2.5)
    cv_loop = normalize_rms_peak(cv_loop, target_rms_db=-19.0, max_peak_db=-2.0)
    report.append(encode_mp3(cv_loop, AMB_OUT / "cave_drip.mp3"))

    # 6. seam_rift.mp3
    print("  -> seam_rift.mp3")
    seam_base = cv_seg[: int(30.5 * SR)].copy()
    seam_base = apply_eq(seam_base, hp_hz=30, lp_hz=2600)
    seam_base = normalize_rms_peak(seam_base, target_rms_db=-20.0, max_peak_db=-4.0)
    wind_bp = apply_eq(pad_or_tile_loop(ow, 30.5)[: int(30.5 * SR)], bp_hz=(120.0, 750.0))
    wind_bp = normalize_rms_peak(wind_bp, target_rms_db=-28.0, max_peak_db=-10.0)
    t_arr = np.arange(len(seam_base), dtype=np.float32) / SR
    # Very slow breathing low resonance (58 Hz + 116 Hz), realistic & restrained
    dur_s = len(seam_base) / SR
    lfo = 0.6 + 0.4 * np.sin(2.0 * np.pi * (2.0 / dur_s) * t_arr)  # integer cycles for seamless loop
    res = (np.sin(2.0 * np.pi * 58.0 * t_arr) * 0.7 + np.sin(2.0 * np.pi * 116.0 * t_arr) * 0.3) * lfo
    res *= db_to_lin(-30.0)
    seam_mix = seam_base + wind_bp * 0.65 + res[:, None]
    seam_loop = equal_power_loop(seam_mix, xfade_s=2.5)
    seam_loop = normalize_rms_peak(seam_loop, target_rms_db=-19.5, max_peak_db=-2.5)
    report.append(encode_mp3(seam_loop, AMB_OUT / "seam_rift.mp3"))

    # 7. river_kyoto.mp3
    print("  -> river_kyoto.mp3")
    rv = decode_to_array(sources["river"])
    rv_proc = apply_eq(rv, hp_hz=60, lp_hz=3800)
    rv_pad = pad_or_tile_loop(rv_proc, 26.5, xfade_s=2.2)[: int(26.5 * SR)]
    rv_pad = normalize_rms_peak(rv_pad, target_rms_db=-19.5, max_peak_db=-3.0)
    ow_rv = normalize_rms_peak(apply_eq(pad_or_tile_loop(ow, 26.5)[: int(26.5 * SR)], hp_hz=60, lp_hz=3200), target_rms_db=-35.5, max_peak_db=-14.0)
    rv_loop = equal_power_loop(rv_pad + ow_rv, xfade_s=2.5)
    rv_loop = normalize_rms_peak(rv_loop, target_rms_db=-19.5, max_peak_db=-2.5)
    report.append(encode_mp3(rv_loop, AMB_OUT / "river_kyoto.mp3"))

    # 8. clubroom_clock.mp3 (period-locked loop so ticks never stutter!)
    print("  -> clubroom_clock.mp3")
    clk = decode_to_array(sources["clock"])
    clk_mono = np.mean(clk, axis=1)
    T = detect_clock_period(clk_mono)
    clk_dur = len(clk) / SR
    xf_clk = max(T * 1.0, 0.9)
    # Trim to exact integer multiple of T plus overlap
    n_cycles = max(8, int((clk_dur - 1.0) // T))
    # Leave 0.3s margin at start so we cut between ticks
    start_clk = int(0.3 * SR)
    total_clk_s = n_cycles * T
    xf_clk_s = round(min(2.0, max(T, 1.0)) / T) * T
    total_with_xf = int(round((total_clk_s + xf_clk_s) * SR))
    if start_clk + total_with_xf > len(clk):
        n_cycles -= 2
        total_clk_s = n_cycles * T
        total_with_xf = int(round((total_clk_s + xf_clk_s) * SR))
    clk_seg = clk[start_clk : start_clk + total_with_xf]
    clk_seg = apply_eq(clk_seg, hp_hz=80, lp_hz=3500)
    # Mix soft indoor air (-22 dB relative)
    ra = decode_to_array(sources["room_atmo"])
    ra_eq = apply_eq(ra, hp_hz=60, lp_hz=2500)
    ra_pad = pad_or_tile_loop(ra_eq, len(clk_seg) / SR + 1.0)[: len(clk_seg)]
    clk_rms = float(np.sqrt(np.mean(clk_seg ** 2)))
    ra_rms = float(np.sqrt(np.mean(ra_pad ** 2))) + 1e-9
    clk_mix = clk_seg + ra_pad * (clk_rms * db_to_lin(-10.0) / ra_rms)
    clk_loop = equal_power_loop(clk_mix, xfade_s=xf_clk_s)
    # Ensure at least 20s by exact integer-cycle tiling if short
    while len(clk_loop) < int(20.0 * SR):
        clk_loop = np.concatenate([clk_loop, clk_loop], axis=0)
    clk_loop = normalize_rms_peak(clk_loop, target_rms_db=-21.0, max_peak_db=-3.0)
    print(f"    clock loop: {len(clk_loop)/SR:.3f}s ({n_cycles} cycles of {T:.4f}s)")
    report.append(encode_mp3(clk_loop, AMB_OUT / "clubroom_clock.mp3"))

    # 9. lab_hum.mp3
    print("  -> lab_hum.mp3")
    lh = decode_to_array(sources["ac_hum1"])
    lh_eq = apply_eq(lh, hp_hz=45, lp_hz=2800)
    lh_pad = pad_or_tile_loop(lh_eq, 26.5, xfade_s=2.0)[: int(26.5 * SR)]
    lh_pad = normalize_rms_peak(lh_pad, target_rms_db=-20.5, max_peak_db=-4.0)
    m60 = decode_to_array(sources["mains_60"])
    m60_eq = apply_eq(m60, hp_hz=50, lp_hz=360)
    m60_pad = pad_or_tile_loop(m60_eq, 26.5, xfade_s=0.5)[: int(26.5 * SR)]
    m60_pad = normalize_rms_peak(m60_pad, target_rms_db=-44.0, max_peak_db=-20.0)
    lh_loop = equal_power_loop(lh_pad + m60_pad, xfade_s=2.5)
    lh_loop = normalize_rms_peak(lh_loop, target_rms_db=-20.5, max_peak_db=-3.5)
    report.append(encode_mp3(lh_loop, AMB_OUT / "lab_hum.mp3"))

    # 10. pc_night.mp3
    print("  -> pc_night.mp3")
    pc = decode_to_array(sources["ac_hum2"])
    pc_eq = apply_eq(pc, bp_hz=(75.0, 2200.0))
    pc_pad = pad_or_tile_loop(pc_eq, 26.5, xfade_s=2.0)[: int(26.5 * SR)]
    pc_loop = equal_power_loop(pc_pad, xfade_s=2.5)
    pc_loop = normalize_rms_peak(pc_loop, target_rms_db=-21.5, max_peak_db=-4.0)
    report.append(encode_mp3(pc_loop, AMB_OUT / "pc_night.mp3"))

    # 11. konbini_hum.mp3 (use clean steady 2.0s-16.5s compressor hum, excluding the 18-19s door/bump spike)
    print("  -> konbini_hum.mp3")
    fr = decode_to_array(sources["fridge"])
    fr_seg = fr[int(2.0 * SR) : min(len(fr), int(16.5 * SR))]
    fr_eq = apply_eq(fr_seg, hp_hz=95, lp_hz=3200)
    fr_pad = pad_or_tile_loop(fr_eq, 22.5, xfade_s=2.0)[: int(22.5 * SR)]
    fr_loop = equal_power_loop(fr_pad, xfade_s=2.5)
    fr_loop = normalize_rms_peak(fr_loop, target_rms_db=-20.0, max_peak_db=-3.0)
    report.append(encode_mp3(fr_loop, AMB_OUT / "konbini_hum.mp3"))

    # 12. indoor_quiet.mp3
    print("  -> indoor_quiet.mp3")
    iq_pad = pad_or_tile_loop(ra_eq, 26.5, xfade_s=2.0)[: int(26.5 * SR)]
    iq_loop = equal_power_loop(iq_pad, xfade_s=2.5)
    iq_loop = normalize_rms_peak(iq_loop, target_rms_db=-22.0, max_peak_db=-4.0)
    report.append(encode_mp3(iq_loop, AMB_OUT / "indoor_quiet.mp3"))

    # ── Situational One-Shot SFX ──
    # 13. train_tunnel.mp3 (~2.6s)
    print("  -> sfx/train_tunnel.mp3")
    tt_n = int(round(2.6 * SR))
    tt_raw = train_seg[:tt_n].copy()
    tt_low = apply_eq(tt_raw, hp_hz=32, lp_hz=680) * 2.2
    tt_mid = apply_eq(tt_raw, bp_hz=(180.0, 1800.0)) * 0.9
    tt = tt_low + tt_mid
    # Pressure envelope: 0.3s rush in -> 1.4s muffled tunnel roar -> 0.9s fade out
    t_tt = np.arange(len(tt), dtype=np.float32) / SR
    env_tt = np.ones_like(t_tt)
    m_in = t_tt < 0.3
    m_out = t_tt > 1.7
    env_tt[m_in] = np.sin(t_tt[m_in] / 0.3 * np.pi * 0.5)
    env_tt[m_out] = np.cos((t_tt[m_out] - 1.7) / 0.9 * np.pi * 0.5)
    tt = tt * env_tt[:, None]
    tt = normalize_peak(tt, target_peak_db=-2.0)
    report.append(encode_mp3(tt, SFX_OUT / "train_tunnel.mp3"))

    # 14. footsteps.mp3 (~2.2s)
    print("  -> sfx/footsteps.mp3")
    wk = decode_to_array(sources["walk_gravel"])
    if len(wk) >= int(1.6 * SR):
        fs_seg = wk[: min(len(wk), int(2.2 * SR))].copy()
    else:
        st1 = decode_to_array(sources["footstep_gravel"])
        buf = np.zeros((int(2.2 * SR), 2), dtype=np.float32)
        for i, pos in enumerate([0.05, 0.58, 1.12, 1.66]):
            mix_at(buf, st1, pos, gain=0.95 - i * 0.08, pan=-0.12 + (i % 2) * 0.24)
        fs_seg = buf
    fs_seg = apply_eq(fs_seg, hp_hz=60, lp_hz=1600)
    fs_mono_rev = add_simple_reverb(np.mean(fs_seg, axis=1), decay_s=0.45, wet=0.35)
    fs_out = np.stack([fs_mono_rev, fs_mono_rev], axis=1)[: int(2.2 * SR)]
    fs_out = fade_edges(fs_out, 0.03, 0.3)
    fs_out = normalize_peak(fs_out, target_peak_db=-3.0)
    report.append(encode_mp3(fs_out, SFX_OUT / "footsteps.mp3"))

    # 15. camera_shutter.mp3 (~0.6s)
    print("  -> sfx/camera_shutter.mp3")
    sh = decode_to_array(sources["shutter"])
    sh_mono = np.mean(sh, axis=1)
    pk_idx = int(np.argmax(np.abs(sh_mono)))
    st_sh = max(0, pk_idx - int(0.05 * SR))
    ed_sh = min(len(sh), st_sh + int(0.6 * SR))
    sh_seg = fade_edges(sh[st_sh:ed_sh], 0.008, 0.08)
    sh_seg = normalize_peak(sh_seg, target_peak_db=-2.2)
    report.append(encode_mp3(sh_seg, SFX_OUT / "camera_shutter.mp3"))

    # 16. wind_chime.mp3 (~2.8s)
    print("  -> sfx/wind_chime.mp3")
    wc = decode_to_array(sources["windchime"])
    wc_mono = np.mean(wc, axis=1)
    # Find brightest 2.8s segment
    wc_win = int(2.8 * SR)
    wc_best_st, wc_best_e = 0, -1.0
    for st_i in range(0, max(1, len(wc_mono) - wc_win), int(0.5 * SR)):
        seg_i = wc_mono[st_i : st_i + wc_win]
        e = float(np.sqrt(np.mean(seg_i ** 2)))
        if e > wc_best_e:
            wc_best_e, wc_best_st = e, st_i
    wc_seg = wc[wc_best_st : wc_best_st + wc_win]
    wc_seg = apply_eq(wc_seg, hp_hz=220, lp_hz=8500)
    wc_seg = fade_edges(wc_seg, 0.12, 0.7)
    wc_seg = normalize_peak(wc_seg, target_peak_db=-3.0)
    report.append(encode_mp3(wc_seg, SFX_OUT / "wind_chime.mp3"))

    print("\n=== OUTPUT REPORT ===")
    print(f"{'FILE':<32} | {'DUR':>6} | {'BYTES':>8} | {'RMS':>7} | {'PEAK':>7}")
    print("-" * 72)
    for r in report:
        print(f"{r['file']:<32} | {r['dur_s']:>5.2f}s | {r['bytes']:>8} | {r['rms_db']:>5.1f}dB | {r['peak_db']:>5.1f}dB")

    print("\n=== SOURCE ATTRIBUTION MANIFEST ===")
    for k, title in SOURCE_FILES.items():
        m = meta_map[title]
        print(f"{k}: {m['title']} | {m['license']} | {m['artist']} | {m['desc_url']}")

    manifest_path = CACHE_DIR / "manifest.json"
    manifest_path.write_text(
        json.dumps({"best_train": best_train_k, "report": report, "sources": meta_map}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print(f"\nManifest saved to {manifest_path}")


if __name__ == "__main__":
    main()
