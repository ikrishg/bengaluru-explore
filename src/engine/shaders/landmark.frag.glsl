// Windows, glass and niches are drawn here, so that the models stay small. The kinds of walls are defined from outside

varying vec3 vWorld, vNormal, vColour;
varying vec2 vUv;
flat varying int vWall;

float within(float x, float from, float to, float blur) {
  return smoothstep(from - blur, from + blur, x) * (1.0 - smoothstep(to - blur, to + blur, x));
}

// Bars that come once in every 1, as wide as duty, seen through a pixel as wide as wide: thin ones get paler, they never flicker
float bars(float x, float duty, float wide) {
  x = fract(x); // small numbers are exact
  float from = x - wide * 0.5,
    to = x + wide * 0.5;
  return (floor(to) * duty + min(fract(to), duty) - floor(from) * duty - min(fract(from), duty)) / wide;
}
vec2 pixelOf(vec2 p) {
  return clamp(fwidth(p), 0.0005, 8.0);
}

// Along the wall and up. A cut stone does not know on which side of the house it is
vec2 onWall(vec3 n) {
  return abs(n.y) > 0.8
    ? vWorld.xz
    : vec2(abs(n.x) > abs(n.z) ? vWorld.z : vWorld.x, vWorld.y);
}
// Blocks in courses, blotches of some metres, and streaks where the rain runs down. Marble and plaster show less of it
vec3 weathered(vec3 colour, vec3 n) {
  vec2 p = onWall(n),
    block = p / vec2(1.25, 0.52);
  block.x += 0.5 * mod(floor(block.y), 2.0);
  vec2 wide = pixelOf(block);
  float fine = 1.0 - smoothstep(0.3, 1.0, max(wide.x, wide.y)),
    pale = smoothstep(0.42, 0.58, min(vColour.r, vColour.b + 0.08)),
    joint = 1.0 - (1.0 - bars(block.x, 0.02, wide.x)) * (1.0 - bars(block.y, 0.045, wide.y)),
    blotch = fractalNoise(p * vec2(0.34, 0.42) + 3.0),
    streak = noise(vec2(p.x * 1.4, p.y * 0.08)) * (1.0 - smoothstep(0.3, 0.9, abs(n.y)));
  colour *= 1.0 + (random(floor(block)) - 0.5) * mix(0.34, 0.07, pale) * fine;
  colour *= 1.0 - joint * mix(0.34, 0.13, pale);
  colour *= 1.0 + (blotch - 0.5) * mix(0.5, 0.18, pale);
  colour *= 1.0 - smoothstep(0.5, 0.9, streak) * mix(0.2, 0.12, pale);
  return colour * mix(vec3(1.0), vec3(1.0, 0.98, 0.94), smoothstep(0.42, 0.7, blotch) * 0.6);
}
// 1 inside of an arch in the middle of a bay. wide: half its width; from: its foot, spring: where it begins to bend, top. All in bays
float inArch(vec2 bay, float wide, float from, float spring, float top, vec2 blur) {
  float aside = min(abs(bay.x - 0.5) / wide, 1.0);
  return within(bay.x, 0.5 - wide, 0.5 + wide, blur.x) * within(bay.y, from, mix(spring, top, 1.0 - pow(aside, 1.8)), blur.y);
}

const float FLOOR = 7.5, // metres: of the upper hall
  CEILING = 21.4,
  DEEP = 26.0;

// What is seen through a large window at this place: floor, ceiling, columns, plants and the wall at the back. In a: how much light is there
vec4 roomBehind(vec3 sight, vec3 out_, vec3 ceilingColour, float detail, bool isTall) {
  vec3 along = cross(vec3(0.0, 1.0, 0.0), out_);
  float into = max(-dot(sight, out_), 0.05),
    low = isTall || vWorld.y < FLOOR ? 0.0 : FLOOR,
    high = !isTall && vWorld.y < FLOOR ? FLOOR - 0.8 : max(CEILING, vWorld.y + 1.0),
    toLevel = abs((sight.y > 0.0 ? high : low) - vWorld.y) / max(abs(sight.y), 0.0001),
    toBack = DEEP / into,
    t = min(toLevel, toBack);
  vec3 place = vWorld + sight * t;
  float u = dot(place, along),
    deep = into * t;
  vec3 colour;
  if (toBack < toLevel) {
    // shops and counters, brighter below
    float shop = random(vec2(floor(u / 9.0), low)),
      up = place.y - low;
    colour = mix(ceilingColour * 0.55, vec3(0.62, 0.5, 0.36), 0.3 + 0.4 * shop) * (up < 3.2 ? 1.25 : 0.75);
    colour *= 1.0 - 0.45 * step(0.94, fract(u / 9.0));
  } else if (sight.y > 0.0) {
    float lamp = smoothstep(0.36, 0.1, length(fract(vec2(u, deep) / 6.0) - 0.5));
    colour = ceilingColour * (0.85 + 0.25 * step(0.5, fract(u / 1.2)) * detail) + lamp * 0.7;
  } else colour = vec3(0.4, 0.37, 0.32) * (0.85 + 0.3 * noise(vec2(u, deep) * 0.4));
  // one row of columns, and plants in front of it
  vec3 inRow = vWorld + sight * (8.0 / into),
    inFront = vWorld + sight * (3.0 / into);
  if (8.0 / into < t) {
    float beside = abs(fract(dot(inRow, along) / 18.0) - 0.5) * 18.0;
    colour = mix(colour, ceilingColour * 0.85, 1.0 - smoothstep(0.7, 0.9 + (1.0 - detail) * 0.8, beside));
  }
  if (3.0 / into < t) {
    float w = dot(inFront, along),
      tuft = 1.1 + 0.9 * noise(vec2(w * 1.7, 3.0));
    if (random(vec2(floor(w / 7.0), low + 2.0)) < 0.5 && inFront.y - low < tuft)
      colour = mix(colour, vec3(0.05, 0.1, 0.03) * (0.6 + noise(inFront.xy * 3.0)), detail);
  }
  return vec4(colour, exp(-deep * 0.028));
}

void main() {
  vec3 n = normalize(vNormal),
    sight = normalize(vWorld - uCamera);
  if (!gl_FrontFacing) n = -n;
  vec2 bay = fract(vUv),
    id = floor(vUv),
    blur = clamp(fwidth(vUv) * 0.7, 0.004, 0.4);
  float detail = 1.0 - smoothstep(0.35, 0.9, max(blur.x, blur.y) * 2.2),
    glass = 0.0,
    shade = 0.0, // open to a hall behind the wall
    shine = 0.0; // daylight that falls in
  vec3 colour = vColour * (0.86 + 0.22 * fractalNoise(vWorld.xz * 0.12 + vWorld.y * 0.2));

  bool isStone =
    vWall == STONE ||
    vWall == NICHES ||
    vWall == ARCHES ||
    vWall == ARCADE ||
    vWall == COLUMNS ||
    vWall == PANELS ||
    vWall == GOTHIC ||
    vWall == JALI ||
    vWall == STRIPES ||
    vWall == SCRIPT;
  if (isStone) colour = weathered(vColour, n);

  if (vWall == NICHES) {
    // blind arches, a little deeper than the wall, dark under their top
    float niche = inArch(bay, 0.24, 0.1, 0.46, 0.74, blur),
      edge = inArch(bay, 0.31, 0.05, 0.48, 0.82, blur) - niche,
      cornice = within(bay.y, 0.9, 1.2, blur.y);
    colour *= mix(0.88, 1.0 + 0.16 * edge + 0.14 * cornice - niche * (0.34 + 0.4 * smoothstep(0.1, 0.75, bay.y)), detail);
  } else if (vWall == PANELS) {
    // red stone, set off with lines of white marble
    vec3 marble = vec3(0.62, 0.59, 0.53) * (colour / vColour);
    float frame =
        within(bay.x, 0.06, 0.94, blur.x) * within(bay.y, 0.04, 0.96, blur.y) -
        within(bay.x, 0.095, 0.905, blur.x) * within(bay.y, 0.07, 0.93, blur.y),
      niche = inArch(bay, 0.25, 0.1, 0.48, 0.74, blur),
      edge = inArch(bay, 0.29, 0.08, 0.49, 0.79, blur) - niche,
      star = 1.0 - smoothstep(0.035, 0.055, min(length(bay - vec2(0.2, 0.83)), length(bay - vec2(0.8, 0.83))));
    colour *= 1.0 - niche * mix(0.3, 0.3 + 0.45 * smoothstep(0.1, 0.74, bay.y), detail);
    colour = mix(colour, marble, clamp(frame + edge + star, 0.0, 1.0) * mix(0.35, 0.85, detail));
  } else if (vWall == GOTHIC) {
    // a pointed window: two lights and a round one above them, a moulding of two kinds of stone, a sill and a string course
    float outer = inArch(bay, 0.3, 0.16, 0.5, 0.86, blur),
      inner = inArch(bay, 0.24, 0.18, 0.5, 0.79, blur),
      post = within(bay.x, 0.478, 0.522, blur.x) * step(bay.y, 0.62),
      rose = 1.0 - smoothstep(0.05, 0.07, length((bay - vec2(0.5, 0.64)) * vec2(1.0, 0.8))),
      light_ = inner * (1.0 - post) * max(1.0 - within(bay.y, 0.56, 0.6, blur.y), rose),
      sill = max(within(bay.y, 0.1, 0.15, blur.y) * within(bay.x, 0.14, 0.86, blur.x), within(bay.y, 0.93, 1.2, blur.y)),
      spoke = step(0.5, fract(atan(bay.y - 0.5, bay.x - 0.5) * 2.6));
    colour = mix(colour, mix(vec3(0.5, 0.44, 0.34), colour * 0.62, spoke * step(0.5, bay.y)), (outer - inner) * detail);
    colour = mix(colour, vec3(0.5, 0.45, 0.36), sill * 0.75 * detail);
    colour *= 1.0 - 0.35 * within(bay.y, 0.88, 0.93, blur.y) * detail;
    colour = mix(colour, vec3(0.025, 0.03, 0.035), light_ * mix(0.55, 1.0, detail));
    glass = light_ * 0.8;
  } else if (vWall == CARVED) {
    // courses of figures under ledges, deep in shadow, and ribs that run up through them
    vec2 p = onWall(n),
      cell = p / vec2(0.62, 1.15);
    cell.x += 0.5 * mod(floor(cell.y), 2.0);
    vec2 wide = pixelOf(cell),
      f = fract(cell);
    float fine = 1.0 - smoothstep(0.25, 0.9, max(wide.x, wide.y)),
      figure = 1.0 - smoothstep(0.16, 0.42, length((f - vec2(0.5, 0.42)) * vec2(1.0, 0.8))),
      ledge = smoothstep(0.8, 0.86, f.y),
      under = within(f.y, 0.62, 0.8, 0.05),
      rib = 0.5 + 0.5 * cos(p.x * 1.9),
      course = 0.5 + 0.5 * cos(p.y * 1.37);
    colour = weathered(vColour, n) * (0.78 + 0.2 * rib) * (0.84 + 0.2 * course);
    colour *= mix(0.8, 0.5 + 0.62 * figure * (0.8 + 0.4 * random(floor(cell))) + 0.55 * ledge - 0.22 * under, fine);
  } else if (vWall == JALI) {
    vec2 at = onWall(n) / 0.34,
      field = vec2(at.x + at.y, at.x - at.y),
      wide = pixelOf(field);
    float hole = bars(field.x, 0.55, wide.x) * bars(field.y, 0.55, wide.y);
    colour *= 1.0 - 0.8 * hole;
    shade = hole;
  } else if (vWall == STRIPES) colour *= 1.0 - 0.75 * bars(vUv.x + 0.06, 0.12, pixelOf(vUv).x);
  else if (vWall == SCRIPT) {
    vec2 p = onWall(n),
      wide = pixelOf(p * 5.0);
    float letters = smoothstep(0.45, 0.6, noise(vec2(p.x * 5.0, p.y * 2.2)) * 0.6 + noise(p * 6.0 + 9.0) * 0.4);
    colour *= mix(0.86, 0.62 + 0.55 * letters, 1.0 - smoothstep(0.3, 1.2, wide.x));
  } else if (vWall == CLAY) {
    vec2 flat_ = normalize(n.xz + 1e-4),
      tile = vec2(dot(vWorld.xz, vec2(-flat_.y, flat_.x)) / 0.3, dot(vWorld.xz, flat_) / 0.42),
      wide = pixelOf(tile);
    float fine = 1.0 - smoothstep(0.25, 1.0, max(wide.x, wide.y));
    colour = vColour * (0.72 + 0.56 * fractalNoise(vWorld.xz * 0.35 + vWorld.y * 0.3));
    colour *= mix(0.86, 0.6 + 0.5 * sin(3.14159 * fract(tile.x)), fine) * (1.0 - 0.35 * bars(tile.y, 0.12, wide.y));
    colour *= 1.0 + (random(floor(tile)) - 0.5) * 0.4 * fine;
  } else if (vWall == GRASS) {
    vec2 p = vWorld.xz;
    colour = vColour * (0.66 + 0.5 * fractalNoise(p * 0.12) + 0.3 * noise(p * 1.7));
  } else if (vWall == ARCHES) {
    float round = length(vec2((bay.x - 0.5) / 0.17, (bay.y - 0.6) / 0.15)),
      isTop = step(0.6, bay.y),
      opening = max(
        within(bay.x, 0.33, 0.67, blur.x) * within(bay.y, 0.14, 0.6, blur.y),
        (1.0 - smoothstep(0.9, 1.1, round)) * isTop
      ),
      trim = max(
        within(bay.x, 0.25, 0.75, blur.x) * within(bay.y, 0.08, 0.62, blur.y),
        (1.0 - smoothstep(1.3, 1.5, round)) * isTop
      );
    colour = mix(colour, vec3(0.62, 0.58, 0.5), trim * (1.0 - opening) * 0.8 * detail);
    colour = mix(colour, vec3(0.03, 0.035, 0.04), opening * mix(0.5, 1.0, detail));
    colour = mix(colour, vec3(0.6, 0.56, 0.49), within(bay.y, 0.93, 1.2, blur.y) * detail);
    glass = opening;
  } else if (vWall == ARCADE) {
    // a pointed arch, open, in a field that lies a little deeper
    float aside = abs(bay.x - 0.5),
      arch = 0.62 + 0.2 * (1.0 - pow(min(aside / 0.31, 1.0), 1.75)),
      opening = within(bay.x, 0.19, 0.81, blur.x) * within(bay.y, 0.04, arch, blur.y),
      field = within(bay.x, 0.1, 0.9, blur.x) * within(bay.y, -0.2, 0.88, blur.y);
    colour *= mix(0.95, 1.0 - 0.16 * field * (1.0 - opening), detail);
    colour *= mix(1.0, mix(0.3, 0.1 + 0.16 * (1.0 - bay.y), detail), opening);
    shade = opening;
  } else if (vWall == COLUMNS) {
    // between two bands: round columns, dark behind them
    float gap = within(bay.x, 0.2, 0.8, blur.x) * within(bay.y, 0.05, 0.86, blur.y),
      across = clamp(abs(fract(bay.x + 0.5) - 0.5) / 0.2, 0.0, 1.0);
    colour *= mix(1.0, 1.08 - 0.34 * across * across, detail * (1.0 - gap) * within(bay.y, 0.05, 0.86, blur.y));
    colour *= mix(1.0, mix(0.34, 0.12 + 0.16 * (1.0 - bay.y), detail), gap);
    shade = gap;
  } else if (vWall == PIERS) {
    float strip = within(bay.x, 0.2, 0.8, blur.x),
      storey = 1.0 - within(bay.y, 0.26, 1.3, blur.y);
    vec3 pane = mix(vec3(0.02, 0.032, 0.052), vec3(0.1, 0.12, 0.14), storey * detail);
    colour = mix(colour, pane, strip * mix(0.75, 1.0, detail));
    glass = strip * (1.0 - storey * 0.6);
  } else if (vWall == HOMES) {
    // a window, and beside it a balcony with a pane in front
    bool isBalcony = mod(id.x, 3.0) > 1.5;
    float opening =
        within(bay.x, isBalcony ? 0.04 : 0.2, isBalcony ? 0.96 : 0.8, blur.x) *
        within(bay.y, isBalcony ? 0.05 : 0.3, 0.86, blur.y),
      pane = isBalcony ? within(bay.y, -0.2, 0.36, blur.y) * within(bay.x, 0.04, 0.96, blur.x) : 0.0;
    colour = mix(colour, vec3(0.035, 0.045, 0.055), opening * mix(0.55, 1.0, detail));
    colour = mix(colour, vec3(0.2, 0.24, 0.25), pane * detail * 0.8);
    colour *= 1.0 - 0.35 * within(bay.y, 0.9, 1.2, blur.y) * detail;
    glass = opening * (1.0 - pane * 0.7);
  } else if (vWall == CURTAIN || vWall == GLOW) {
    float frame = 1.0 - within(bay.x, 0.05, 0.95, blur.x) * within(bay.y, 0.07, 1.3, blur.y);
    colour = mix(vColour * (0.65 + 0.5 * random(id)), vec3(0.36, 0.38, 0.4), frame * mix(0.35, 0.8, detail));
    glass = 1.0 - frame * detail;
  } else if (vWall == METAL) {
    vec2 sheet = vWorld.xz / vec2(0.62, 9.0),
      wide = pixelOf(sheet);
    colour = vColour * (0.93 + 0.1 * fractalNoise(vWorld.xz * 0.05)) * (1.0 - 0.22 * bars(sheet.x, 0.1, wide.x));
    colour *= 1.0 - 0.18 * bars(sheet.y, 0.012, wide.y);
    glass = 0.12;
  } else if (vWall == SLATS) {
    float board = dot(vWorld, abs(n.y) > 0.5 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0)) / 0.42,
      wide = pixelOf(vec2(board)).x;
    colour = vColour * (0.9 + 0.2 * mix(random(vec2(floor(board), 1.0)), 0.5, min(1.0, wide * 1.5)));
    colour *= 1.0 - 0.5 * bars(board, 0.3, wide);
  } else if (vWall == LATTICE) {
    // boards one way and the other, dark above them, and here and there a skylight
    vec2 board = vWorld.xz / vec2(0.55, 1.1),
      wide = pixelOf(board),
      field = vWorld.xz / 9.0,
      fieldWide = pixelOf(field);
    float crossed = 1.0 - (1.0 - bars(board.x, 0.42, wide.x)) * (1.0 - bars(board.y, 0.3, wide.y)),
      isOpen =
        step(0.62, random(floor(field) + 0.37)) *
        bars(field.x - 0.17, 0.66, fieldWide.x) *
        bars(field.y - 0.17, 0.66, fieldWide.y);
    colour = vColour * mix(0.5, 1.12, crossed);
    shine = isOpen * mix(1.0, 0.35, crossed);
  } else if (vWall == SOLAR) {
    // panels in groups, skylights between them, and the pale roof around
    vec2 cell = vWorld.xz / 4.5,
      wide = pixelOf(cell),
      panel = vWorld.xz / vec2(1.12, 2.25),
      panelWide = pixelOf(panel),
      bay = vWorld.xz / 18.0,
      bayWide = pixelOf(bay);
    float which = random(floor(cell) + vec2(3.7, 1.3)),
      covered = bars(cell.x - 0.045, 0.91, wide.x) * bars(cell.y - 0.045, 0.91, wide.y);
    covered *= 1.0 - (1.0 - (1.0 - bars(bay.x, 0.075, bayWide.x)) * (1.0 - bars(bay.y, 0.06, bayWide.y)));
    float isBlurred = smoothstep(0.35, 1.0, max(wide.x, wide.y)),
      dark = mix(step(which, 0.62), 0.62, isBlurred) * covered,
      clear_ = mix(step(0.62, which) * step(which, 0.8), 0.18, isBlurred) * covered,
      frames = 1.0 - (1.0 - bars(panel.x, 0.06, panelWide.x)) * (1.0 - bars(panel.y, 0.035, panelWide.y));
    colour = mix(colour, vec3(0.05, 0.045, 0.047) + 0.09 * frames, dark);
    colour = mix(colour, vec3(0.13, 0.16, 0.17) + 0.1 * frames, clear_);
    glass = 0.3 * dark + 0.45 * clear_;
    shine = clear_ * uNight * 0.55;
  } else if (vWall == ROAD) {
    vec2 wide = pixelOf(vUv);
    float line = bars(vUv.x + 0.022, 0.044, wide.x) * bars(vUv.y / 9.0, 0.34, wide.y / 9.0);
    colour *= 0.62 + 0.24 * noise(vWorld.xz * 0.55) + 0.36 * fractalNoise(vWorld.xz * 0.03);
    colour = mix(colour, vec3(0.5, 0.49, 0.46), line);
    // from 200 across on it is paved with slabs
    if (vUv.x > 190.0) {
      vec2 slab = vWorld.xz / vec2(1.2, 1.8),
        slabWide = pixelOf(slab);
      colour = vColour * (0.86 + 0.18 * mix(random(floor(slab)), 0.5, min(1.0, slabWide.x * 2.0)));
      colour *= 1.0 - 0.35 * (1.0 - (1.0 - bars(slab.x, 0.03, slabWide.x)) * (1.0 - bars(slab.y, 0.02, slabWide.y)));
    }
    // from 50 across on, and from 250, it lies under a roof. Where no shadows are drawn it is darker by itself
    if (mod(vUv.x, 200.0) > 50.0) colour *= mix(0.5, 1.0, clamp(max(uShadowLook.x * 1.4, uNight), 0.0, 1.0));
  } else if (vWall == HEDGE) {
    // leaves, and flowers in clouds of one colour
    vec2 at = vec2(vWorld.x + vWorld.z, vWorld.y + vWorld.x * 0.7);
    float near = 1.0 - smoothstep(0.1, 0.5, pixelOf(at).x),
      leaves = mix(0.5, noise(at * 5.0), near),
      cloud = fractalNoise(vec2(vWorld.z * 0.11, 3.0)),
      bloom =
        smoothstep(0.56, 0.68, noise(at * vec2(1.6, 2.4)) * 0.75 + cloud * 0.3) *
        mix(0.75, step(0.42, noise(at * 7.0 + 5.0)), near);
    vec3 petals = cloud < 0.42 ? vec3(0.4, 0.05, 0.17) : cloud < 0.6 ? vec3(0.47, 0.13, 0.27) : vec3(0.44, 0.27, 0.3);
    colour = mix(vColour * (0.55 + 0.95 * leaves), petals * (0.7 + 0.5 * leaves), bloom);
  } else if (vWall == COFFERS) {
    // diamonds between white ribs, deeper in the middle, on a ceiling and on the columns that open up into it
    vec2 at = abs(n.y) > 0.8 ? vWorld.xz / vec2(5.4, 7.6) : vUv,
      field = vec2(at.x + at.y, at.x - at.y),
      wide = pixelOf(field),
      cell = abs(fract(field) - 0.5) * 2.0;
    float fine = 1.0 - smoothstep(0.35, 1.1, max(wide.x, wide.y)),
      far = max(cell.x, cell.y),
      soft = max(wide.x, wide.y) * 1.4 + 0.03,
      rib = smoothstep(0.76 - soft, 0.76 + soft, far);
    colour = vColour * mix(0.72, mix(0.42 + 0.34 * far, 1.0, rib), fine);
    shine = mix(0.1, 1.0 - smoothstep(0.2, 0.34 + soft, far), fine) * step(0.8, -n.y) * 0.85;
  } else if (vWall == LOUVRES) {
    // rows of narrow panes between the sheets of a roof
    vec2 wide = pixelOf(vUv);
    float pane = bars(vUv.x, 0.42, wide.x) * bars(vUv.y, 0.86, wide.y);
    colour *= 1.0 - 0.5 * pane;
    glass = 0.25 * pane;
  } else if (vWall == CANES) {
    vec2 wide = pixelOf(vUv);
    float round = 1.0 - pow(2.0 * bay.x - 1.0, 2.0) * 0.75,
      joint = bars(vUv.y / 1.3 + random(vec2(id.x, 4.0)), 0.035, pixelOf(vUv / 1.3).y);
    colour =
      vColour *
      mix(round, 0.75, clamp(wide.x * 1.6, 0.0, 1.0)) *
      (0.88 + 0.24 * mix(random(vec2(id.x, 2.0)), 0.5, min(1.0, wide.x)));
    colour *= 1.0 - 0.3 * joint;
  } else if (vWall == CAGE) {
    vec2 wide = pixelOf(vUv);
    float cane = 1.0 - (1.0 - bars(vUv.x, 0.34, wide.x)) * (1.0 - bars(vUv.y, 0.1, wide.y));
    if (cane < 0.5 && wide.x < 0.22) discard;
    colour = vColour * mix(0.42, 1.0, wide.x < 0.22 ? 1.0 : cane);
  }

  float open = n.y < -0.3 ? 0.55 : mix(0.6, 1.0, smoothstep(0.0, 9.0, vWorld.y));
  vec3 light = lit(colour, n, open, sunOn(vWorld, n)),
    ray = reflect(sight, n);
  light = mix(light, mirroredSky(vec3(ray.x, abs(ray.y), ray.z)), glass * (0.2 + 0.6 * pow(1.0 - max(dot(-sight, n), 0.0), 3.0)));

  if (vWall == WATER) {
    vec2 ripple = vec2(noise(vWorld.xz * 1.3 + uTime * 0.25), noise(vWorld.xz * 1.3 + 7.0 - uTime * 0.2)) - 0.5;
    vec3 sky = reflect(sight, normalize(vec3(ripple.x * 0.07, 1.0, ripple.y * 0.07)));
    light = mix(light, mirroredSky(vec3(sky.x, abs(sky.y), sky.z)), 0.22 + 0.7 * pow(1.0 - max(-sight.y, 0.0), 3.0));
  } else if (vWall == GILDED) {
    vec3 gold = vec3(1.0, 0.72, 0.3);
    light = mix(light, mirroredSky(vec3(ray.x, abs(ray.y), ray.z)) * gold * 1.25, 0.42);
  }

  if (vWall == HALL) {
    // clear glass between thin posts
    vec3 out_ = normalize(vNormal);
    float along = dot(vWorld, cross(vec3(0.0, 1.0, 0.0), out_));
    bool isTeal = vColour.r - vColour.b < 0.1;
    vec2 pane = vec2(along / (isTeal ? 2.4 : 3.0), vWorld.y / (isTeal ? 1.7 : 2.1)),
      wide = pixelOf(pane);
    float fine = 1.0 - smoothstep(0.2, 0.8, wide.x),
      frame = 1.0 - (1.0 - bars(pane.x, 0.045, wide.x)) * (1.0 - bars(pane.y, 0.045, wide.y));
    vec4 room = roomBehind(sight, out_, vColour, fine, isTeal);
    vec3 tint = isTeal ? vec3(0.42, 0.8, 0.72) : vec3(1.0, 0.93, 0.8);
    float facing = max(dot(-sight, n), 0.0);
    light = lit(room.rgb * tint, vec3(0.0, 1.0, 0.0), isTeal ? 0.75 : 1.35, 0.0) * (0.42 + 0.7 * room.a);
    light = mix(
      light,
      mirroredSky(vec3(ray.x, abs(ray.y), ray.z)),
      (isTeal ? 0.1 : 0.04) + (isTeal ? 0.45 : 0.6) * pow(1.0 - facing, 4.0)
    );
    light = mix(light, lit(isTeal ? vec3(0.22, 0.24, 0.24) : vec3(0.3, 0.24, 0.17), n, 1.0, sunOn(vWorld, n)), frame * 0.8);
    light +=
      uNight * room.rgb * mix(tint, vec3(1.0), 0.6) * (0.35 + 0.65 * room.a) * vec3(1.1, 0.9, 0.64) * 0.6 * (1.0 - frame * 0.8);
    glass = 1.0;
  }

  bool isModern = vWall == GLOW || vWall == CURTAIN || vWall == PIERS;
  vec2 room = vec2(floor(id.x / (isModern ? 4.0 : 1.0)), id.y);
  float isOn =
      vWall == GLOW || vWall == LOUVRES
        ? 0.75
        : step(0.5, random(room + float(vWall) * 7.0)) * (0.65 + 0.35 * random(id)),
    roof = smoothstep(0.25, 1.0, n.y);
  vec3 lamp = isModern ? mix(vec3(1.0, 0.74, 0.44), vec3(0.95, 0.96, 1.0), 0.6) : vec3(1.0, 0.74, 0.44),
    floodlight = isModern
      ? vec3(1.0, 0.86, 0.66) * 0.22 * (1.0 - 0.85 * roof)
      : vec3(1.0, 0.8, 0.52) * (0.95 * exp(-vWorld.y * 0.03) + 0.18) * (1.0 - 0.8 * roof);
  light += uNight * lamp * shade * 0.1;
  if (vWall == SLATS || vWall == LATTICE || vWall == COFFERS) {
    // the sunlit ground shines up at a ceiling
    light += colour * uSunColour * uExposure * 0.1 * smoothstep(0.2, -0.6, n.y);
    vec2 spot = abs(fract(vWorld.xz / 6.0) - 0.5) * 6.0;
    light +=
      uNight *
      vec3(1.0, 0.8, 0.52) *
      (colour * mix(0.2, 0.7, step(n.y, -0.3)) +
        smoothstep(0.5, 0.1, length(spot)) * step(n.y, -0.5) * detail * (vWall == COFFERS ? 0.0 : 1.4));
    if (vWall == COFFERS) light += uNight * vec3(1.0, 0.8, 0.55) * (colour * 0.5 + shine * 0.9);
  }
  // light from around finds its way under a roof
  if (vWall == ROAD && mod(vUv.x, 200.0) > 50.0)
    light += colour * vec3(1.0, 0.9, 0.74) * uSunColour * uExposure * 0.13 * uShadowLook.x;
  // through a skylight by day, and out of it at night
  light = mix(light, (uSkyColour * 0.7 + uHazeColour * 0.5) * uExposure * 1.5, shine * (1.0 - uNight));
  light += vec3(1.0, 0.78, 0.48) * shine * uNight * (vWall == SOLAR ? 0.8 : 0.05);
  if (vWall == LIGHT) light = vColour * mix((uSkyColour * 0.6 + uHazeColour * 0.5) * uExposure, vec3(vUv.y), uNight);
  if (vWall == CANES || vWall == CAGE)
    light += colour * (uSunColour * uExposure * 0.07 + uNight * vec3(1.0, 0.8, 0.52) * 0.85 * (1.0 - 0.7 * roof));
  else if (vWall == LIGHT) glass = 0.0;
  else if (vWall == BARE) {
    // round bars keep their shape in the shade
    light *= 0.74 + 0.42 * abs(n.x * 0.75 + n.z * 0.66) + 0.26 * abs(n.y);
    light += colour * (uSunColour * uExposure * 0.05 + uNight * vec3(1.0, 0.82, 0.56) * 0.4 * (1.0 - 0.85 * roof));
  } else if (vWall == ROAD) light += uNight * (colour * vec3(1.0, 0.8, 0.55) * 0.9 + vec3(0.05, 0.034, 0.017));
  else if (vWall != HALL && vWall != SOLAR && vWall != WATER)
    light += uNight * (lamp * glass * isOn * 0.3 * mix(0.7, 1.0, detail) + colour * floodlight * (1.0 - glass));

  vec3 ink = mix(vec3(0.8, 0.77, 0.71), pow(vColour, vec3(0.4545)), 0.45) * (n.y > 0.5 ? 1.05 : 0.9);
  gl_FragColor = vec4(onPaper(finish(light, vWorld), ink, vWorld), 1.0);
}
