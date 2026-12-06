"""Comparativas documentales de capturas runtime, sin alterar sus imágenes."""
from pathlib import Path
from PIL import Image, ImageDraw

root = Path(__file__).resolve().parents[2] / 'docs/evidencia/ART.RUN.01'
for width in (1280, 1920):
    for kind, left, label in (
        ('antes-despues', f'antes-{width}.png', 'Antes: Sistema Runico 2.0 (0f2ed1a)'),
        ('reliquias-runas', f'reliquias-regresion-{width}.png', 'Reliquias: Camara ornamental'),
    ):
        images = [Image.open(root / n).convert('RGB') for n in (left, f'mixtas-{width}.png')]
        comparison = Image.new('RGB', (width * 2 + 16, images[0].height + 44), '#15121a')
        draw = ImageDraw.Draw(comparison)
        for i, title in enumerate((label, 'ART.RUN.01: Santuario Arcano')):
            x = i * (width + 16)
            draw.text((x + 12, 14), title, fill='#ead5ae')
            comparison.paste(images[i], (x, 44))
        comparison.save(root / f'comparativa-{kind}-{width}.jpg', quality=92)
