# Images

| File | Purpose | Source and license |
|---|---|---|
| `tabla-harmonium-1440.webp`, `tabla-harmonium-720.webp` | Landing page picture, in two sizes | Original 3D render made for SurTaal by `tools/hero-image`. No photograph, stock image or outside artwork was used. |
| `favicon.svg` | Browser tab icon: the head of a tabla from above | Original drawing made for SurTaal. |

To render the picture again (needs a graphics card and ffmpeg):

```
node tools/hero-image/render.mjs hero.png 1680 1120 420
```

Then scale it to 1440 and 720 pixels wide and save as WebP.
