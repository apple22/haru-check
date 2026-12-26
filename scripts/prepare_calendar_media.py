"""Build silent calendar backgrounds and hourly gallery stills from local source videos."""
from pathlib import Path
import shutil
import subprocess

ROOT = Path(__file__).resolve().parents[1]
SOURCES = {
    "kimyuyeon": ("kimyuyeon.mp4", [0, 18, 36, 90, 162, 180]),
    "songhayeong": ("songhayeong.mp4", [24, 36, 48, 72, 84, 120]),
    "kimchaehyeon": ("kimchehyeon.mp4", [6, 13, 26, 39, 52, 143]),
}


def ffmpeg_path():
    installed = shutil.which("ffmpeg")
    if installed:
        return installed
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


def run(*args):
    subprocess.run([ffmpeg_path(), "-hide_banner", "-loglevel", "error", "-y", *map(str, args)], check=True)


def main():
    for key, (filename, seconds) in SOURCES.items():
        source = ROOT / "assets" / "videos" / filename
        if not source.is_file():
            raise FileNotFoundError(source)
        video = ROOT / "assets" / "videos" / "calendar" / f"{key}.mp4"
        video.parent.mkdir(parents=True, exist_ok=True)
        run("-i", source, "-map", "0:v:0", "-c:v", "copy", "-an", "-movflags", "+faststart", video)
        photos = ROOT / "assets" / "calendar" / key
        photos.mkdir(parents=True, exist_ok=True)
        for index, second in enumerate(seconds, 1):
            output = photos / f"photo-{index}.jpg"
            run("-ss", second, "-i", source, "-frames:v", 1, "-vf", "scale=960:-2", "-q:v", 4, output)
        print(f"{key}: silent video and {len(seconds)} gallery photos")


if __name__ == "__main__":
    main()
