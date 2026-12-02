"""Comprueba la biblioteca ART.UI.02.1 y, opcionalmente, reexporta sus PXO."""

import argparse
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from PIL import Image


ROOT = Path(__file__).resolve().parents[3]
MANIFEST = Path(__file__).with_name("manifiesto.json")


def verify(entry, pixelorama, temporary):
    source = ROOT / entry["pxo"]
    png = ROOT / entry["png"]
    size = (entry["ancho"], entry["alto"])
    with Image.open(png) as image:
        if image.size != size:
            raise ValueError(f"{png}: dimensiones {image.size}, se esperaba {size}")
        pixels = image.convert("RGBA").tobytes()

    cuts = entry["cortes"]
    if cuts is not None and not 0 < 2 * cuts < min(size):
        raise ValueError(f"{png}: corte inválido ({cuts})")

    # Las referencias conservan los archivos de los lotes anteriores.
    if source.parent != MANIFEST.parent:
        if not source.is_file():
            raise FileNotFoundError(source)
        return False

    with ZipFile(source) as project:
        info = json.loads(project.read("data.json"))
        if (info["size_x"], info["size_y"]) != size:
            raise ValueError(f"{source}: dimensiones distintas del manifiesto")
        if len(info["frames"]) != 1 or len(info["layers"]) != 3:
            raise ValueError(f"{source}: se esperaba un fotograma y tres capas")
        combined = Image.new("RGBA", size)
        for layer in range(1, 4):
            raw = project.read(f"image_data/frames/1/layer_{layer}")
            combined.alpha_composite(Image.frombytes("RGBA", size, raw))
        if pixels != combined.tobytes() or pixels != project.read("image_data/final_images/1"):
            raise ValueError(f"{source}: el fotograma o sus capas difieren del PNG")

    if pixelorama:
        exported = temporary / png.name
        subprocess.run(
            [pixelorama, "--headless", "--quit", "--", "--export",
             "-o", str(exported), str(source)],
            capture_output=True, check=True, timeout=60,
        )
        with Image.open(exported) as image:
            if image.size != size or image.convert("RGBA").tobytes() != pixels:
                raise ValueError(f"{source}: la exportación de Pixelorama difiere del PNG")
    return True


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pixelorama", help="Ruta al ejecutable de Pixelorama")
    args = parser.parse_args()
    entries = json.loads(MANIFEST.read_text(encoding="utf-8"))
    if len({entry["id"] for entry in entries}) != len(entries):
        raise ValueError("El manifiesto contiene identificadores duplicados")
    with TemporaryDirectory(prefix="runas-art-ui-02-1-") as directory:
        verified = sum(verify(entry, args.pixelorama, Path(directory)) for entry in entries)
    print(f"{len(entries)} piezas, {verified} PXO comprobados")


if __name__ == "__main__":
    main()
