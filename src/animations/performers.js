import * as T from "three";

export const positions = [0.246, 0.388, 0.615, 0.754, 0.5];
const V = (...p) => new T.Vector3(...p);
const up = V(0, 1, 0);
const sphere = new T.SphereGeometry(1, 14, 10);
const cube = new T.BoxGeometry();
const cylinder = new T.CylinderGeometry(1, 1, 1, 16);
const tapered = new T.CylinderGeometry(0.69, 1, 1, 10);
const black = new T.MeshStandardMaterial({ color: 0x21181d, roughness: 0.74 });
const steel = new T.MeshStandardMaterial({ color: 0x62504a, roughness: 0.41 });
const bronze = new T.MeshStandardMaterial({ color: 0x95713b, roughness: 0.43 });
function group(parent, x = 0, y = 0, z = 0) {
  const o = new T.Group();
  o.position.set(x, y, z);
  parent.add(o);
  return o;
}
function part(g, geo, x, y, z, w, h, d, mat = black) {
  const o = new T.Mesh(geo, mat);
  o.position.set(x, y, z);
  o.scale.set(w, h, d);
  g.add(o);
  return o;
}
function oval(g, x, y, z, w, h, d, m) {
  return part(g, sphere, x, y, z, w, h, d, m);
}
function box(g, x, y, z, w, h, d, m) {
  return part(g, cube, x, y, z, w, h, d, m);
}
function link(g, r, m = black, taper = false) {
  const o = part(g, taper ? tapered : cylinder, 0, 0, 0, r, 1, r, m);
  const delta = V();
  return (a, b) => {
    o.position.lerpVectors(a, b, 0.5);
    o.scale.y = delta.subVectors(b, a).length();
    o.quaternion.setFromUnitVectors(up, delta.normalize());
  };
}
function profile(g, points, z, depth) {
  const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
  return part(
    g,
    new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false }),
    0,
    0,
    z,
    1,
    1,
    1,
  );
}
function fretboard(g, bass) {
  const guitar = group(g, -0.079, 0.037, 0.205);
  if (bass) {
    oval(guitar, -0.077, 0, 0, 0.21, 0.132, 0.05);
    oval(guitar, 0.04, 0.054, 0, 0.17, 0.054, 0.04).rotation.z = 0.3;
    oval(guitar, 0.04, -0.061, 0, 0.135, 0.046, 0.04);
  } else
    profile(
      guitar,
      [
        [-0.34, 0.18],
        [0.055, 0.063],
        [0.195, 0.119],
        [0.111, 0],
        [0.162, -0.092],
        [0.026, -0.069],
        [-0.35, -0.19],
        [-0.156, 0],
      ],
      -0.03,
      0.058,
    );
  const length = bass ? 0.83 : 0.746;
  box(guitar, length / 2, 0, 0, length, 0.049, 0.044);
  profile(
    guitar,
    [
      [length - 0.02, 0.029],
      [length + 0.15, 0.058],
      [length + 0.125, 0.005],
      [length - 0.01, -0.032],
    ],
    -0.02,
    0.04,
  );
  for (let i = 0; i < 4; i++)
    oval(
      guitar,
      length + 0.025 * i,
      0.041 + 0.006 * i,
      0,
      0.009,
      0.02,
      0.009,
      steel,
    );
  for (let i = -1; i <= 1; i++)
    box(
      guitar,
      length / 2 - 0.055,
      0.009 * i,
      0.033,
      length + 0.18,
      0.002,
      0.002,
      steel,
    );
  return guitar;
}

function drumKit(g) {
  const cymbals = [];
  for (const s of [-1, 1]) {
    const x = s * 0.193;
    part(g, cylinder, x, 0.194, 0.31, 0.19, 0.21, 0.19).rotation.x =
      Math.PI / 2;
    const rim = new T.TorusGeometry(0.187, 0.008, 6, 36);
    part(g, rim, x, 0.194, 0.42, 1, 1, 1, steel);
    for (let j = 0; j < 2; j++) {
      const dx = s * (0.15 + j * 0.31);
      part(
        g,
        cylinder,
        dx,
        0.474 - j * 0.116,
        0.27,
        0.125,
        0.15,
        0.125,
      ).rotation.x = 0.28;
      box(g, dx, 0.2, 0.23, 0.011, 0.43, 0.013, steel);
      const cx = s * (0.42 + j * 0.285),
        h = 0.922 - j * 0.16;
      const base = V(cx * 0.87, 0.08, 0.22);
      link(g, 0.008, steel)(base, V(base.x, h - 0.12, 0.22));
      link(g, 0.007, steel)(V(base.x, h - 0.12, 0.22), V(cx, h + 0.033, 0.22));
      for (const d of [-1, 1])
        link(
          g,
          0.006,
          steel,
        )(V(base.x, 0.16, 0.22), V(base.x + d * 0.105, 0, 0.29));
      const disc = oval(g, cx, h, 0.22, 0.208, 0.016, 0.174, bronze);
      cymbals.push({ disc, s, j });
      oval(g, cx, h + 0.008, 0.22, 0.04, 0.023, 0.04, bronze);
    }
  }
  return (pulse, power) =>
    cymbals.forEach(({ disc, s, j }) => {
      disc.rotation.z =
        s * (0.15 + 0.11 * j + power * 0.125 * Math.sin(5 * pulse + j));
    });
}
function keys(g) {
  for (const s of [-1, 1]) {
    link(g, 0.021)(V(-0.32 * s, 0, 0.29), V(0.32 * s, 0.624, 0.29));
    box(g, s * 0.34, 0.012, 0.29, 0.19, 0.025, 0.19);
  }
  box(g, 0, 0.644, 0.285, 1.032, 0.101, 0.253);
  for (let j = 0; j < 24; j++)
    box(g, -0.45 + j * 0.039, 0.692, 0.41, 0.034, 0.01, 0.01, steel);
}
function musician(scene, i) {
  const singer = i === 4;
  const drummer = i === 1,
    keyboard = i === 3;
  const g = group(
    scene,
    16 * (positions[i] - 0.5),
    drummer ? -1.517 : -1.77,
    singer ? 0.42 : 0,
  );
  if (singer) g.scale.setScalar(1.095);
  const body = group(g, 0, drummer ? 0.32 : 0.675);
  const hips = drummer ? 0.32 : 0.675;
  const hair = group(body, 0, 0.512, 0);
  oval(body, 0, 0, 0, 0.151, 0.126, 0.102);
  oval(body, 0, 0.203, 0, 0.166, 0.264, 0.106);
  oval(body, 0, 0.349, 0, 0.204, 0.102, 0.097);
  oval(body, 0, 0.439, 0, 0.066, 0.102, 0.075);
  oval(hair, 0, 0.048, 0, 0.094, 0.128, 0.11);
  oval(hair, 0, 0.069, -0.039, 0.115, 0.134, 0.111);
  const locks = [];
  const strandMaterial = new T.MeshBasicMaterial({ color: 0x120d13 });
  for (let n = 0; n < 22; n++) {
    const a = n * 2.4;
    const len = 0.18 + Math.random() * (i === 0 ? 0.29 : 0.17);
    const lock = group(hair, Math.sin(a) * 0.087, 0.103, Math.cos(a) * 0.068);
    part(
      lock,
      new T.CylinderGeometry(0.041, 0.002, len, 6),
      0,
      -len / 2,
      0,
      1,
      1,
      1,
      strandMaterial,
    );
    locks.push(lock);
  }
  const arms = [];
  let greeting = 0;
  const raisedSide = singer ? 1 : -1;
  const raisedHand = V(raisedSide * 0.32, 0.84, 0.105);
  // Soft contact shadows anchor the silhouettes to the floor.
  const shade = oval(g, 0, 0.006, 0, drummer ? 0.88 : 0.47, 0.022, 0.13);
  shade.material = new T.MeshBasicMaterial({
    color: 0x130b0b,
    transparent: true,
    opacity: 0.73,
  });
  for (const s of [-1, 1]) {
    const spread = keyboard ? 0.17 : i === 0 || singer ? 0.305 : 0.23;
    const knee = V(s * (spread * 0.73 + 0.052), hips * 0.54, 0.071);
    const ankle = V(s * spread, 0.061, 0);
    link(g, 0.086, black, true)(V(0.076 * s, hips, 0), knee);
    oval(g, ...knee.toArray(), 0.063, 0.081, 0.074);
    link(g, 0.069, black, true)(knee, ankle);
    oval(g, ankle.x + 0.031 * s, 0.039, 0.054, 0.088, 0.043, 0.115);
    box(g, ankle.x + 0.029 * s, 0.015, 0.055, 0.161, 0.028, 0.15);
    const shoulder = V(s * 0.167, 0.344, 0.029);
    const upper = link(body, 0.058, black, true),
      lower = link(body, 0.049, black, true);
    const joint = oval(body, 0, 0, 0, 0.043, 0.05, 0.045);
    const palm = oval(body, 0, 0, 0, 0.042, 0.048, 0.039, steel);
    const stick = drummer ? link(body, 0.007, steel) : null;
    arms.push((hand, angle) => {
      const lift = s === raisedSide ? greeting : 0;
      if (lift > 0) {
        hand.lerp(raisedHand, lift);
        hand.x += s * 0.24 * Math.sin(Math.PI * lift);
        if (stick) angle = T.MathUtils.lerp(angle, 1.35, lift);
      }
      // Two segments meet at the elbow, behind the wrist in stage depth.
      const elbow = shoulder.clone().lerp(hand, 0.48);
      elbow.x += s * (drummer ? 0.105 : 0.067);
      elbow.y -= (s > 0 && !keyboard ? 0.13 : 0.074) * (1 - lift);
      elbow.z -= 0.058;
      upper(shoulder, elbow);
      lower(elbow, hand);
      joint.position.copy(elbow);
      palm.position.copy(hand);
      if (stick)
        stick(
          hand,
          V(
            hand.x + s * 0.325 * Math.cos(angle),
            hand.y + 0.325 * Math.sin(angle),
            hand.z + 0.04,
          ),
        );
    });
  }
  if (keyboard) keys(g);
  const kit = drummer ? drumKit(g) : null;
  const guitar =
    !drummer && !keyboard && !singer ? fretboard(body, i === 2) : null;
  let mic;
  if (singer) {
    mic = group(body);
    part(mic, cylinder, 0, -0.06, 0, 0.023, 0.216, 0.023, steel);
    oval(mic, 0, 0.064, 0, 0.044, 0.058, 0.044, steel);
    // Long split coat and a spare mic stand.
    profile(
      body,
      [
        [-0.138, 0.15],
        [0.14, 0.15],
        [0.25, -0.48],
        [0.05, -0.34],
        [0, -0.12],
        [-0.12, -0.46],
        [-0.28, -0.51],
      ],
      -0.12,
      0.095,
    );
    link(g, 0.011, steel)(V(-0.35, 0, 0.22), V(-0.24, 1.05, 0.22));
    link(g, 0.012)(V(-0.47, 0, 0.22), V(-0.22, 0, 0.22));
    link(g, 0.015)(V(-0.255, 1.04, 0.22), V(-0.116, 1.08, 0.22));
  }
  let power = 0;
  return (time, beat, enabled, hovered, dt) => {
    greeting = T.MathUtils.damp(greeting, hovered && !enabled ? 1 : 0, 10, dt);
    power = T.MathUtils.damp(power, enabled ? 1 : 0, enabled ? 5 : 14, dt);
    const pulse = beat * Math.PI * 2;
    const sway = Math.sin(pulse * 0.5 + i);
    const nod = 0.5 - 0.5 * Math.cos(pulse);
    body.rotation.z =
      0.015 * Math.sin(time * 1.25 + i) +
      power * (drummer ? 0.048 : 0.136) * sway;
    body.rotation.x = 0.06 + power * (0.09 + 0.2 * nod);
    body.position.y = hips - power * 0.039 * nod;
    hair.rotation.x = 0.14 + power * (0.14 + 0.38 * nod);
    hair.rotation.z =
      0.055 * Math.sin(time + i) + power * 0.18 * Math.sin(pulse + 0.4);
    locks.forEach((lock, j) => {
      lock.rotation.z =
        Math.sin(j * 2.4) * 0.25 +
        power *
          (0.28 * Math.sin(pulse - 0.7 - j * 0.018) +
            0.08 * Math.sin(j + time * 6));
      lock.rotation.x =
        -hair.rotation.x -
        body.rotation.x +
        Math.cos(j * 2.4) * 0.34 +
        power * 0.29 * Math.cos(pulse - 0.84);
    });
    if (singer) {
      const reach = 0.5 + 0.5 * Math.sin(pulse * 0.25);
      const grip = V(-0.156 + 0.103 * power, 0.19 + 0.283 * power, 0.196);
      mic.position.copy(grip);
      mic.rotation.z = -0.59;
      arms[0](grip);
      arms[1](
        V(
          0.24 + power * (0.18 + 0.1 * reach),
          -0.02 + power * (0.37 + 0.32 * reach),
          0.14,
        ),
      );
      hair.rotation.x = 0.17 - power * (0.23 + 0.26 * reach);
      body.rotation.z = -0.056 + power * 0.115 * sway;
    } else if (guitar) {
      guitar.rotation.z =
        (i === 2 ? 0.56 : 0.44) +
        power * (0.12 * sway + 0.055 * Math.sin(pulse));
      const wrist = V(
        0.435 + power * 0.087 * Math.sin(pulse * 0.5),
        -0.006,
        0.044,
      );
      wrist.applyQuaternion(guitar.quaternion).add(guitar.position);
      arms[1](wrist);
      arms[0](
        V(
          -0.126,
          0.041 + power * 0.069 * Math.sin(pulse * (i === 0 ? 0.5 : 2)),
          0.26,
        ),
      );
    } else if (kit) {
      kit(pulse, power);
      arms.forEach((arm, j) => {
        const lift =
          power * (0.5 - 0.5 * Math.cos(pulse * (j ? 2 : 1) + j * 0.94));
        arm(
          V((j ? 1 : -1) * (0.228 + 0.055 * lift), 0.235 + 0.285 * lift, 0.225),
          -0.26 + lift * 1.68,
        );
      });
    } else {
      arms.forEach((arm, j) => {
        const lift = power * (0.5 + 0.5 * Math.sin(pulse * 2 + j));
        const hand = V(
          (j ? 1 : -1) * 0.205 + power * 0.093 * sway,
          0.704 + 0.066 * lift,
          0.259,
        );
        hand
          .sub(body.position)
          .applyQuaternion(body.quaternion.clone().invert());
        arm(hand);
      });
    }
  };
}
export function performers(scene) {
  const people = positions.map((_, i) => musician(scene, i));
  return (time, beat, active, hover, dt) =>
    people.forEach((move, i) =>
      move(time, beat, active[i], hover === i, dt),
    );
}
