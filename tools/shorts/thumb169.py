"""16:9 thumbnail (1280x720) from a vertical Shorts cover: blurred, darkened fill + the cover in the middle.
python3 tools/shorts/thumb169.py <cover_1080x1920.jpg> <out_1280x720.jpg>"""
import sys
from PIL import Image, ImageFilter, ImageEnhance
c = Image.open(sys.argv[1]).convert('RGB')
bg = c.resize((1280, int(1280 * 1920 / 1080))).crop((0, 400, 1280, 1120)).filter(ImageFilter.GaussianBlur(28))
bg = ImageEnhance.Brightness(bg).enhance(0.6)
fg = c.resize((405, 720), Image.LANCZOS); bg.paste(fg, ((1280 - 405) // 2, 0))
bg.save(sys.argv[2], quality=92)
