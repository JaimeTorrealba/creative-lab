
## what is better for performance, is working well but is slow (CannyEdgeDetector) — 2026-12-01 12:30

### Which performance fixes to apply
**Answer:** 1 and 2: only rerun the detector when the image, σ or threshold changes, and cap the processing resolution with a pane option (1024 / 2048 / full)

## It works, but is very very slow, how can we improve the fps? (Aura) — 2026-12-08 20:30

### Which FPS fixes to apply
**Answer:** Ask for the fast GPU (powerPreference 'high-performance'), Cap DPR + no MSAA, Depth-only pre-pass

## We got a UX problem, filtering "fire"/"logo" repeats the element infinitely in its column — 2026-12-22 12:00

### How to stop small result sets repeating in the drift wall
**Answer:** Still layout for small results: when the results can't fill the screen, show each card once, centred, in balanced rows, keeping tilt/parallax/hover lift and only stopping the drift, with a fade between modes
