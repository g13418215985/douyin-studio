"""
musiclib — 原创配乐生成库（MIDI 作曲 + FluidSynth 渲染）

设计目的：
- 每期配乐都是原创作曲，版权清晰（音色库 FluidR3_GM，MIT 许可）。
- 以“小节/拍”为单位写作，与视频的镜头时间轴共用同一个 BPM，
  便于镜头切换、情绪转折与音乐节点对齐（beat-to-cut）。
- 渲染出的 stems（分轨）可单独混音、做自动化。

用法：见 audio/episodes/ep001_music.py
"""
from __future__ import annotations

import subprocess
from dataclasses import dataclass, field
from pathlib import Path

import mido

TPB = 480  # ticks per beat
SF2 = "/usr/share/sounds/sf2/FluidR3_GM.sf2"

# General MIDI 常用音色（0-based program number）
GM = {
    "piano": 0, "bright_piano": 1, "epiano": 4, "celesta": 8, "glock": 9,
    "musicbox": 10, "vibes": 11, "marimba": 12, "harp": 46,
    "strings": 48, "slow_strings": 49, "synth_strings": 50, "choir": 52,
    "violin": 40, "viola": 41, "cello": 42, "contrabass": 43,
    "tremolo": 44, "pizz": 45, "timpani": 47, "horn": 60, "brass": 61,
    "flute": 73, "clarinet": 71, "oboe": 68,
    "pad_warm": 89, "pad_halo": 94, "pad_sweep": 95, "pad_new_age": 88,
    "nylon_guitar": 24,
}

NOTE_NAMES = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def n(name: str) -> int:
    """'C4' -> 60, 'F#3' -> 54, 'Bb2' -> 46"""
    letter = name[0]
    rest = name[1:]
    acc = 0
    while rest and rest[0] in "#b":
        acc += 1 if rest[0] == "#" else -1
        rest = rest[1:]
    octave = int(rest)
    return 12 * (octave + 1) + NOTE_NAMES[letter] + acc


CHORD_SHAPES = {
    "": [0, 4, 7], "m": [0, 3, 7], "7": [0, 4, 7, 10], "maj7": [0, 4, 7, 11],
    "m7": [0, 3, 7, 10], "sus2": [0, 2, 7], "sus4": [0, 5, 7], "add9": [0, 4, 7, 14],
    "maj9": [0, 4, 7, 11, 14], "m9": [0, 3, 7, 10, 14], "6": [0, 4, 7, 9], "dim": [0, 3, 6],
}


def chord(root: str, quality: str = "", inversion: int = 0) -> list[int]:
    base = n(root)
    notes = [base + i for i in CHORD_SHAPES[quality]]
    for _ in range(inversion):
        notes = notes[1:] + [notes[0] + 12]
    return notes


@dataclass
class Track:
    name: str
    program: int
    channel: int
    volume: int = 100
    pan: int = 64
    reverb: int = 60
    chorus: int = 0
    events: list = field(default_factory=list)  # (tick, msg)

    def note(self, beat: float, dur: float, pitch: int, vel: int = 80):
        t0 = int(round(beat * TPB))
        t1 = int(round((beat + dur) * TPB))
        vel = max(1, min(127, int(vel)))
        self.events.append((t0, 1, mido.Message("note_on", note=pitch, velocity=vel, channel=self.channel)))
        self.events.append((max(t0 + 1, t1), 0, mido.Message("note_off", note=pitch, velocity=0, channel=self.channel)))

    def notes(self, beat: float, dur: float, pitches, vel: int = 80, strum: float = 0.0):
        for i, p in enumerate(pitches):
            self.note(beat + i * strum, dur - i * strum, p, vel)

    def cc(self, beat: float, control: int, value: int):
        self.events.append((int(round(beat * TPB)), 0,
                            mido.Message("control_change", control=control, value=max(0, min(127, int(value))), channel=self.channel)))

    def ramp(self, b0: float, b1: float, v0: int, v1: int, control: int = 11, steps_per_beat: int = 8):
        """表情控制器渐变（CC11），用于渐强/渐弱。"""
        total = max(1, int((b1 - b0) * steps_per_beat))
        for i in range(total + 1):
            f = i / total
            self.cc(b0 + (b1 - b0) * f, control, v0 + (v1 - v0) * f)


class Score:
    def __init__(self, bpm: float, beats_per_bar: int = 4):
        self.bpm = bpm
        self.bpb = beats_per_bar
        self.tracks: list[Track] = []

    def bar(self, b: float) -> float:
        """小节号 -> 拍号"""
        return b * self.bpb

    def sec(self, beat: float) -> float:
        return beat * 60.0 / self.bpm

    def add(self, name, program, volume=100, pan=64, reverb=60, chorus=0) -> Track:
        ch = len(self.tracks)
        if ch >= 9:
            ch += 1  # skip drum channel 9
        tr = Track(name, GM.get(program, program) if isinstance(program, str) else program, ch, volume, pan, reverb, chorus)
        self.tracks.append(tr)
        return tr

    def to_midi(self, path: Path, only: list[str] | None = None):
        mid = mido.MidiFile(ticks_per_beat=TPB)
        meta = mido.MidiTrack()
        meta.append(mido.MetaMessage("set_tempo", tempo=mido.bpm2tempo(self.bpm), time=0))
        mid.tracks.append(meta)
        for tr in self.tracks:
            if only and tr.name not in only:
                continue
            mt = mido.MidiTrack()
            setup = [
                mido.Message("program_change", program=tr.program, channel=tr.channel),
                mido.Message("control_change", control=7, value=tr.volume, channel=tr.channel),
                mido.Message("control_change", control=10, value=tr.pan, channel=tr.channel),
                mido.Message("control_change", control=91, value=tr.reverb, channel=tr.channel),
                mido.Message("control_change", control=93, value=tr.chorus, channel=tr.channel),
            ]
            for m in setup:
                mt.append(m.copy(time=0))
            evs = sorted(tr.events, key=lambda e: (e[0], e[1]))
            last = 0
            for t, _, msg in evs:
                mt.append(msg.copy(time=t - last))
                last = t
            mid.tracks.append(mt)
        mid.save(str(path))

    def render(self, out_wav: Path, only: list[str] | None = None, gain: float = 0.5, sr: int = 48000):
        mid_path = out_wav.with_suffix(".mid")
        self.to_midi(mid_path, only)
        subprocess.run([
            "fluidsynth", "-ni", "-g", str(gain), "-r", str(sr),
            "-o", "synth.reverb.active=1", "-o", "synth.reverb.room-size=0.75",
            "-o", "synth.reverb.damp=0.35", "-o", "synth.reverb.width=0.9", "-o", "synth.reverb.level=0.8",
            "-o", "synth.chorus.active=1",
            "-F", str(out_wav), SF2, str(mid_path),
        ], check=True, capture_output=True)
        return out_wav
