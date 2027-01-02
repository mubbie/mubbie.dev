# Cuts each font into the letters nearly every page needs (-core) and the rest (-rest), so a page loads only
# the part it uses. Run it again after changing a font or LETTERS, and copy the line it prints into base.css.
#
#   pip install fonttools brotli && python3 scripts/split-fonts.py
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

FONTS = Path(__file__).parent.parent / 'public/fonts'
LETTERS = {*range(0x20, 0x7F), *map(ord, '\u00a0©°·×àáèéíóöñü–‘’“”…↑↓')}


def cut(font, letters, to):
    # Without its letters' names, a browser draws the typewriter font a hair differently
    options = subset.Options(flavor='woff2', layout_features=['*'], notdef_outline=True, name_IDs=['*'], glyph_names=True)
    whole = subset.load_font(font, options)
    part = subset.Subsetter(options)
    part.populate(unicodes=letters)
    part.subset(whole)
    subset.save_font(whole, to, options)
    print(f'{to.name}: {to.stat().st_size:,} of {font.stat().st_size:,} bytes')


for name in ['plex-sans-400-600', 'source-serif-4-500', 'source-serif-4-500-italic', 'caveat-500', 'plex-mono-400', 'plex-mono-500', 'plex-mono-600']:
    font = FONTS / f'{name}.woff2'
    has = set(TTFont(font).getBestCmap())
    cut(font, has & LETTERS, FONTS / f'{name}-core.woff2')
    cut(font, has - LETTERS, FONTS / f'{name}-rest.woff2')

ends = [[n, n] for n in sorted(LETTERS)]
runs = []
for start, end in ends:
    if runs and runs[-1][1] == start - 1:
        runs[-1][1] = end
    else:
        runs.append([start, end])
print('unicode-range:', ', '.join(f'U+{a:04X}' + (f'-{b:04X}' if b > a else '') for a, b in runs))
