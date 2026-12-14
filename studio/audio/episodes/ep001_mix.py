import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "lib"))
import mixer
root = Path(__file__).resolve().parents[2]
mixer.mix(root / "src/episodes/ep001/cues.json", root / "audio/build/ep001", root / "audio/build/ep001/mix_final.wav")
