#!/usr/bin/env python3
"""Render the KRISHITHON 2026 event music cues and the loopable event bed.

Everything is synthesised here from first principles - Karplus-Strong plucked
strings (tanpura, sitar-like plucks), modal tabla strokes, a dhol, a breathy
bansuri-style flute, FM bells, pads and an algorithmic reverb. No third-party
samples, loops or recordings are used, so the output is original material.

Usage:   python3 tools/render_event_music.py [output_dir]   (default: sfx)
Needs:   numpy, scipy, and an ffmpeg binary with libmp3lame on PATH.

Re-run this script after editing a cue; commit the regenerated .mp3 files.
"""
import os
import subprocess
import sys
import tempfile

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, lfilter, sosfilt

SR = 44100
RNG = np.random.default_rng(20261207)
SA = 261.63  # Sa = C4. Every pitch below is an offset in semitones from this.
REVERB_TAIL = 2.8


def N(semi):
    return SA * 2.0 ** (semi / 12.0)


def tline(dur):
    return np.arange(int(round(dur * SR))) / SR


def stereo(x, pan=0.0):
    ang = (pan + 1.0) * np.pi / 4.0
    return np.stack([x * np.cos(ang), x * np.sin(ang)], axis=-1)


def add(buf, sig, at, pan=0.0):
    if sig.ndim == 1:
        sig = stereo(sig, pan)
    i = int(round(at * SR))
    if i < 0 or i >= len(buf):
        return
    n = min(len(sig), len(buf) - i)
    buf[i:i + n] += sig[:n]


def fade(x, attack=0.002, release=0.05):
    n = len(x)
    t = np.arange(n) / SR
    a = np.minimum(1.0, t / attack) if attack > 0 else np.ones(n)
    r = np.clip((t[-1] - t) / release, 0.0, 1.0) if release > 0 else np.ones(n)
    return x * a * r


# ---------------------------------------------------------------- instruments

def pluck(freq, dur, amp=1.0, t60=2.5, bright=0.6):
    """Karplus-Strong string, implemented as a single IIR filter (fast)."""
    period = max(2, int(SR / freq - 0.5))
    n = int(round(dur * SR))
    exc = RNG.uniform(-1, 1, period) * np.hanning(period + 2)[1:-1]
    smooth = np.convolve(exc, np.ones(5) / 5.0, mode="same")
    exc = bright * exc + (1.0 - bright) * smooth
    g = 10.0 ** (-3.0 / (t60 * freq))  # -60 dB after t60 seconds
    a = np.zeros(period + 2)
    a[0], a[period], a[period + 1] = 1.0, -0.5 * g, -0.5 * g
    x = np.zeros(n)
    x[:period] = exc
    y = lfilter([1.0], a, x)
    y /= np.max(np.abs(y)) + 1e-9
    return fade(y * amp, attack=0.0005, release=0.08)


def dayan(f=300.0, amp=0.5, dur=0.7):
    """Tabla treble stroke: inharmonic membrane modes plus a short stick click."""
    t = tline(dur)
    modes = [(1.00, 0.22, 1.00), (1.59, 0.14, 0.55), (2.14, 0.09, 0.35),
             (2.30, 0.07, 0.28), (2.92, 0.05, 0.14)]  # (ratio, tau_s, level)
    y = sum(lvl * np.sin(2 * np.pi * f * r * t) * np.exp(-t / tau) for r, tau, lvl in modes)
    click = RNG.normal(0, 1, len(t)) * np.exp(-t / 0.004) * 0.25
    return fade((0.35 * y + click) * amp, attack=0.0008, release=0.06)


def bayan(f=90.0, amp=0.5, dur=1.0):
    """Tabla bass stroke: a falling-pitch membrane thump."""
    t = tline(dur)
    fi = f * (1.0 + 0.7 * np.exp(-t / 0.04))
    ph = 2 * np.pi * np.cumsum(fi) / SR
    y = np.sin(ph) * np.exp(-t / 0.30) + 0.3 * np.sin(2 * ph) * np.exp(-t / 0.12)
    click = RNG.normal(0, 1, len(t)) * np.exp(-t / 0.005) * 0.2
    return fade((0.6 * y + click) * amp, attack=0.001, release=0.1)


def dhol(amp=0.6, dur=0.5):
    """Dhol body hit: a pitch-dropping drum plus a bright slap."""
    t = tline(dur)
    fi = 55 + 110 * np.exp(-t / 0.045)
    ph = 2 * np.pi * np.cumsum(fi) / SR
    body = np.sin(ph) * np.exp(-t / 0.14)
    slap = sosfilt(butter(2, 2200 / (SR / 2), "high", output="sos"),
                   RNG.normal(0, 1, len(t)) * np.exp(-t / 0.010))
    return fade((0.85 * body + 0.30 * slap) * amp, attack=0.0008, release=0.08)


def bansuri(f, dur, amp=0.3):
    """Breathy bansuri-style flute with slow vibrato and air noise."""
    t = tline(dur)
    vib = 1.0 + 0.007 * np.sin(2 * np.pi * 5.3 * t) * np.clip((t - 0.2) / 0.6, 0, 1)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR
    tone = np.sin(ph) + 0.22 * np.sin(2 * ph) + 0.06 * np.sin(3 * ph)
    breath = sosfilt(butter(2, [1600 / (SR / 2), 3600 / (SR / 2)], "band", output="sos"),
                     RNG.normal(0, 1, len(t)))
    env = np.minimum(1.0, t / 0.10)
    return fade((0.85 * tone + 0.35 * breath * np.minimum(1.0, t / 0.05)) * env * amp,
                attack=0.01, release=0.22)


def bell(f, dur=2.4, amp=0.22):
    """FM bell with inharmonic partials for a glassy shimmer."""
    t = tline(dur)
    index = 2.2 * np.exp(-t / 0.45)
    car = np.sin(2 * np.pi * f * t + index * np.sin(2 * np.pi * f * 3.5 * t))
    part = (0.35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t / 0.55)
            + 0.14 * np.sin(2 * np.pi * f * 5.40 * t) * np.exp(-t / 0.22))
    return fade((car * np.exp(-t / 1.2) + part) * amp, attack=0.002, release=0.3)


def pad(freqs, dur, amp=0.1, attack=0.8, release=1.5):
    """Warm detuned string-pad chord, low-passed and slowly enveloped."""
    t = tline(dur)
    y = np.zeros(len(t))
    for f in freqs:
        for det in (-0.0015, 0.0015):
            ph = 2 * np.pi * f * (1 + det) * t
            for h in range(1, 7):
                y += np.sin(h * ph) / h ** 1.5
    y /= len(freqs) * 2
    y = sosfilt(butter(2, 1500 / (SR / 2), "low", output="sos"), y)
    env = np.minimum(1.0, t / attack) * np.clip((dur - t) / release, 0.0, 1.0)
    return y * env * amp * 3


def whoosh(dur, f_start, f_end, amp=0.1):
    """Band-noise sweep, built from overlapping windowed segments."""
    n = int(round(dur * SR))
    out = np.zeros(n)
    segs = 16
    seg = n // segs
    for s in range(segs):
        f = f_start * (f_end / f_start) ** (s / (segs - 1))
        band = sosfilt(butter(2, [f * 0.7 / (SR / 2), min(f * 1.4, SR * 0.45) / (SR / 2)],
                              "band", output="sos"), RNG.normal(0, 1, seg * 2))
        win = np.hanning(seg * 2)
        start = s * seg
        m = min(len(band), n - start)
        out[start:start + m] += (band * win)[:m]
    return out / (np.max(np.abs(out)) + 1e-9) * amp


def tanpura(buf, start, dur, sa=SA / 2, amp=0.2, pan=0.0):
    """Four-string tanpura drone (Pa, Sa, Sa, Sa'), one pluck per second."""
    strings = [0.75 * sa, sa, sa, 2 * sa]
    k = 0
    while k < int(dur):
        f = strings[k % 4]
        sig = pluck(f, 9.0, amp=amp * (0.85 + 0.15 * RNG.random()), t60=9.0, bright=0.4)
        add(buf, sig, start + k * 1.0, pan=pan + (0.4 if k % 2 else -0.4))
        k += 1


def melody(buf, notes, start, beat, voice, pan=0.0):
    t = start
    for semi, beats in notes:
        dur = beats * beat
        add(buf, voice(N(semi), dur * 0.98 + 0.2), t, pan=pan)
        t += dur
    return t


# --------------------------------------------------------------- space & master

def make_ir(t60=2.4, length=REVERB_TAIL, seed=3):
    rng = np.random.default_rng(seed)
    n = int(length * SR)
    t = np.arange(n) / SR
    env = np.exp(-6.91 * t / t60)
    b, a = butter(1, 0.25)
    chans = [lfilter(b, a, rng.normal(0, 1, n) * env) for _ in range(2)]
    pre = int(0.015 * SR)
    ir = np.stack([np.concatenate([np.zeros(pre), c])[:n] for c in chans], axis=1)
    return ir / np.sqrt(np.sum(ir ** 2, axis=0, keepdims=True))


IR = make_ir()


def reverb(x, wet=0.35):
    conv = np.stack([fftconvolve(x[:, c], IR[:, c]) for c in range(2)], axis=1)
    dry = np.zeros_like(conv)
    dry[:len(x)] = x
    return dry * 0.85 + conv * wet


def master(x, target_rms_db, ceiling=0.89):
    x = sosfilt(butter(2, 40 / (SR / 2), "high", output="sos"), x, axis=0)
    active = x[np.max(np.abs(x), axis=1) > 1e-4]
    rms = np.sqrt(np.mean(active ** 2)) if len(active) else 1e-6
    x = x * (10 ** (target_rms_db / 20.0) / rms)
    return ceiling * np.tanh(x / ceiling)  # soft ceiling, transparent at normal levels


# ------------------------------------------------------------------------ cues

def cue_welcome():
    d = np.zeros((int(9.0 * SR), 2))
    tanpura(d, 0.0, 7.0, amp=0.20)
    add(d, pad([N(0), N(7), N(12)], 6.5, amp=0.10, attack=0.6, release=1.6), 0.0)
    for k, t in enumerate([0.0, 0.10, 0.19, 0.27, 0.34, 0.40, 0.45, 0.49]):
        add(d, dayan(amp=0.20 + 0.02 * k), 0.9 + t)
    add(d, bayan(amp=0.45), 1.6)
    add(d, dayan(amp=0.45), 1.6)
    melody(d, [(0, 1), (2, 0.5), (4, 0.5), (7, 1), (9, 1.5), (11, 0.5), (12, 2.0)],
           start=2.0, beat=0.62, voice=lambda f, du: bansuri(f, du, amp=0.26), pan=0.2)
    add(d, bell(N(12), amp=0.22), 6.2, pan=-0.2)
    add(d, bell(N(19), amp=0.16), 6.45, pan=0.2)
    return reverb(d)


def cue_lock():
    d = np.zeros((int(3.6 * SR), 2))
    add(d, pad([N(-5), N(0)], 3.2, amp=0.09, attack=1.6, release=0.4), 0.0)
    t, gap, hits = 0.0, 0.14, 0
    while t < 2.45:
        add(d, dayan(amp=0.18 + 0.30 * t / 2.45), t)
        t += gap
        gap = max(0.035, gap * 0.84)
        hits += 1
    add(d, bayan(amp=0.7), 2.5)
    add(d, dayan(amp=0.8), 2.5)
    add(d, bell(N(12), amp=0.25), 2.52)
    return reverb(d)


def cue_correct():
    d = np.zeros((int(3.0 * SR), 2))
    add(d, dayan(amp=0.35), 0.0)
    for k, semi in enumerate([0, 4, 7, 12]):
        add(d, pluck(N(semi), 2.6, amp=0.5, t60=2.2, bright=0.7), 0.09 * k, pan=-0.2 + 0.13 * k)
    for k, semi in enumerate([12, 16, 19, 24]):
        add(d, bell(N(semi), amp=0.20), 0.35 + 0.12 * k, pan=0.3 - 0.2 * k)
    add(d, pad([N(12), N(19), N(24)], 2.2, amp=0.07, attack=0.05, release=1.2), 0.75)
    return reverb(d)


def cue_wrong():
    d = np.zeros((int(3.2 * SR), 2))
    add(d, pad([N(-12), N(-5)], 2.6, amp=0.07, attack=0.3, release=1.0), 0.0)
    tanpura(d, 0.0, 2.6, amp=0.10)
    melody(d, [(-2, 0.9), (-5, 0.9), (-8, 0.9), (-12, 2.0)], start=0.05, beat=0.42,
           voice=lambda f, du: bansuri(f, du, amp=0.24), pan=-0.1)
    return reverb(d)


def cue_victory():
    d = np.zeros((int(13.0 * SR), 2))
    t, gap = 0.0, 0.125
    while t < 2.0:
        add(d, dhol(amp=0.25 + 0.40 * t / 2.0), t)
        t += gap
        gap = max(0.055, gap * 0.93)
    add(d, dhol(amp=0.9, dur=0.8), 2.0)
    add(d, dayan(amp=0.7), 2.0)
    add(d, bayan(amp=0.8), 2.0)
    for k in range(12):
        at = 2.0 + 0.375 * (k + 1)
        add(d, dayan(amp=0.45) if k % 2 == 0 else bayan(amp=0.5), at)
    add(d, pad([N(0), N(4), N(7)], 2.6, amp=0.12, attack=0.1, release=1.0), 2.0)
    add(d, pad([N(-2), N(5), N(9)], 2.2, amp=0.12, attack=0.1, release=1.0), 4.5)
    add(d, pad([N(0), N(7), N(12)], 6.6, amp=0.14, attack=0.1, release=3.5), 6.5)
    melody(d, [(0, 1), (4, 1), (7, 1), (12, 2), (11, 0.5), (9, 0.5), (7, 1), (12, 2.5)],
           start=2.0, beat=0.5, voice=lambda f, du: bansuri(f, du, amp=0.30), pan=0.25)
    for k, semi in enumerate([12, 16, 19, 24, 28, 31]):
        add(d, bell(N(semi), amp=0.19), 6.5 + 0.08 * k, pan=-0.3 + 0.12 * k)
    return reverb(d)


def cue_finish():
    d = np.zeros((int(5.0 * SR), 2))
    add(d, pad([N(0), N(7), N(12)], 4.8, amp=0.10, attack=0.4, release=1.6), 0.0)
    melody(d, [(7, 1.5), (4, 1), (0, 2.5)], start=0.3, beat=0.6,
           voice=lambda f, du: bansuri(f, du, amp=0.26), pan=0.2)
    add(d, bell(N(12), amp=0.20), 2.9)
    add(d, bell(N(19), amp=0.14), 3.3)
    return reverb(d)


def cue_lifeline():
    d = np.zeros((int(2.2 * SR), 2))
    for k, semi in enumerate([12, 14, 16, 19, 21, 24]):
        add(d, bell(N(semi), dur=1.8, amp=0.14 + 0.02 * k), 0.06 * k, pan=-0.4 + 0.16 * k)
    add(d, whoosh(1.6, 500.0, 4000.0, amp=0.12), 0.0)
    return reverb(d)


def cue_transition():
    d = np.zeros((int(1.4 * SR), 2))
    add(d, bayan(amp=0.45), 0.0)
    add(d, dayan(amp=0.35), 0.04)
    add(d, dayan(amp=0.25), 0.12)
    add(d, whoosh(0.8, 2400.0, 500.0, amp=0.10), 0.0)
    return reverb(d)


def cue_bed(loop_len=64.0, tail=10.0):
    """Seamless loop: everything that rings past the end is folded onto the start."""
    ext = np.zeros((int((loop_len + tail) * SR), 2))
    tanpura(ext, 0.0, loop_len, amp=0.11)
    progression = [[0, 7, 12], [2, 9, 14], [4, 11, 16], [6, 13, 18],
                   [7, 14, 19], [4, 11, 16], [2, 9, 14], [0, 7, 12]]
    for k, chord in enumerate(progression):
        add(ext, pad([N(s) for s in chord], 10.0, amp=0.055, attack=2.0, release=2.5),
            8.0 * k, pan=0.2 if k % 2 else -0.2)
    for j in range(int(loop_len / 0.5)):
        at = 0.5 * j
        if j % 8 == 0:
            add(ext, bayan(amp=0.25), at)
            add(ext, dayan(amp=0.22), at)
        elif j % 4 == 0:
            add(ext, dayan(amp=0.12), at)
        elif j % 2 == 1 and RNG.random() < 0.35:
            add(ext, dayan(amp=0.07), at)
    for k in range(4):
        melody(ext, [(0, 1.5), (4, 1), (7, 1.5), (11, 1), (12, 3)], start=4.0 + 16.0 * k,
               beat=0.55, voice=lambda f, du: bansuri(f, du, amp=0.13), pan=0.25)
    for k in range(8):
        add(ext, bell(N(24), dur=2.4, amp=0.05), 8.0 * k + 5.5, pan=-0.3)
    wet = reverb(ext)
    n_loop = int(loop_len * SR)
    out = wet[:n_loop].copy()
    rest = wet[n_loop:]
    out[:len(rest)] += rest[:n_loop]
    return out


# --------------------------------------------------------------------- output

CUES = {
    # name: (builder, target RMS dBFS)
    "welcome": (cue_welcome, -17),
    "lock": (cue_lock, -17),
    "correct": (cue_correct, -17),
    "wrong": (cue_wrong, -18),
    "victory": (cue_victory, -16),
    "finish": (cue_finish, -17),
    "lifeline": (cue_lifeline, -17),
    "transition": (cue_transition, -18),
    "bed": (cue_bed, -26),
}


def write_mp3(samples, path, workdir):
    wav = os.path.join(workdir, os.path.basename(path) + ".wav")
    wavfile.write(wav, SR, (np.clip(samples, -1, 1) * 32767).astype(np.int16))
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav,
                    "-codec:a", "libmp3lame", "-b:a", "160k", "-ac", "2", path], check=True)


def main():
    out_dir = sys.argv[1] if len(sys.argv) > 1 else "sfx"
    os.makedirs(out_dir, exist_ok=True)
    with tempfile.TemporaryDirectory() as workdir:
        for name, (builder, target_db) in CUES.items():
            audio = master(builder(), target_db)
            path = os.path.join(out_dir, f"{name}.mp3")
            write_mp3(audio, path, workdir)
            peak = np.max(np.abs(audio))
            print(f"{name:11s} {len(audio) / SR:6.2f}s  peak {20 * np.log10(peak):6.2f} dBFS  -> {path}")


if __name__ == "__main__":
    main()
