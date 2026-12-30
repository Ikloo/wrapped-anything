# Brand themes

A theme is a JSON file next to `story.json`; put its file name in `theme`. Take colours from the brand's own site or guidelines. Colours only: leave logos out unless the user owns the brand.

```json
{
  "display": "\"Bricolage Grotesque\", system-ui, sans-serif",
  "scale": 1,
  "finale": "navy",
  "spot": "#FF6A3D",
  "palettes": {
    "paper": ["#FFFFFF", "#101828", "#C2410C", "#FFE8DD", "#E6ECF5"],
    "navy": ["#101828", "#FFFFFF", "#FF8A5C", "#22304D", "#3A2A2A"]
  },
  "swatches": ["#101828", "#FF6A3D", "#FFFFFF", "#3B6FD4", "#FFC46B", "#7A8AA8"]
}
```

- Each palette is `[background, text, accent, shape, shape]`. Slides cycle through them, so 4 or more gives variety. The first is the cover.
- `finale` names the palette behind the personality and share card. It needs a dark background.
- The build rejects text below 4.5:1 and accents below 3:1. Shapes sit behind text: keep them close to the background.
- Built in are Bricolage Grotesque and JetBrains Mono. Any other font must already be on the viewer's computer. Set `scale` near 0.78 for a wide font.
- A single slide can ask for a palette with `"color": "navy"`.
