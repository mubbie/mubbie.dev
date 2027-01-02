# Cuts each font into the letters nearly every page needs (-core) and the rest (-rest), so a page loads only
# the part it uses. Run it again after changing a font or LETTERS, and copy the lines it prints into base.css and
# js/maker/frames.js.
#
#   pip install fonttools brotli && python3 scripts/split-fonts.py
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

FONTS = Path(__file__).parent.parent / 'public/fonts'
LETTERS = {*range(0x20, 0x7F), *map(ord, '\u00a0©°·×àáèéíóöñü–‘’“”•…↑↓')}


def cut(font, letters, to):
    # Without its letters' names, a browser draws the typewriter font a hair differently
    options = subset.Options(flavor='woff2', layout_features=['*'], notdef_outline=True, name_IDs=['*'], glyph_names=True)
    whole = subset.load_font(font, options)
    part = subset.Subsetter(options)
    part.populate(unicodes=letters)
    part.subset(whole)
    subset.save_font(whole, to, options)
    print(f'{to.name}: {to.stat().st_size:,} of {font.stat().st_size:,} bytes')


# What the site asks these fonts for. Other letters they hold are left to the device's own
LATIN = {*range(0x100), *range(0x2000, 0x2070), 0x131, 0x152, 0x153, 0x2BB, 0x2BC, 0x2C6, 0x2DA, 0x2DC, 0x304, 0x308, 0x329, 0x20AC, 0x2122, 0x2191, 0x2193, 0x2212, 0x2215}
# Line breaks and the marks that don't show aren't worth fetching a file for, though Safari would
SILENT = {*range(0x20), *range(0x7F, 0xA0), 0xAD, *range(0x200B, 0x2010), *range(0x2028, 0x202F), *range(0x2060, 0x2070)}


def ranges(letters):
    runs = []
    for n in sorted(letters):
        if runs and runs[-1][1] == n - 1:
            runs[-1][1] = n
        else:
            runs.append([n, n])
    return ', '.join(f'U+{a:04X}' + (f'-{b:04X}' if b > a else '') for a, b in runs)


core, rest = set(), set()
for name in ['plex-sans-400-600', 'source-serif-4-500', 'source-serif-4-500-italic', 'caveat-500', 'plex-mono-400', 'plex-mono-500', 'plex-mono-600']:
    font = FONTS / f'{name}.woff2'
    has = set(TTFont(font).getBestCmap())
    cut(font, has & LETTERS, FONTS / f'{name}-core.woff2')
    cut(font, has - LETTERS, FONTS / f'{name}-rest.woff2')
    core |= has & LETTERS
    rest |= (has & LATIN) - LETTERS - SILENT

print('core:', ranges(core))
print('rest:', ranges(rest))
