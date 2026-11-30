import sys
import numpy as np
from PIL import Image

# White background -> transparent while keeping glass translucent ("unmultiply" white).
src, dst = sys.argv[1], sys.argv[2]
a = np.asarray(Image.open(src).convert("RGB")).astype(np.float32)
dist = (255 - a).max(axis=2)            # how far from white
dist[dist < 6] = 0                      # kill near-white noise in bg
alpha = np.clip(dist / 255 * 1.6, 0, 1) # ponytail: 1.6 boost = glass opacity knob
safe = np.maximum(alpha, 1e-3)[..., None]
rgb = np.clip((a - 255 * (1 - safe)) / safe, 0, 255)
out = np.dstack([rgb, alpha[..., None] * 255]).astype(np.uint8)
Image.fromarray(out, "RGBA").save(dst, "WEBP", quality=90, method=6)
assert out[0, 0, 3] == 0, "corner should be transparent"
print(out.shape)
