// FPV drone flight controller: pure math, no dependencies, units in metres / seconds / radians.
// Conventions: X east, Z south, yaw 0 = north (clockwise positive), pitch up positive.
// s.alt is height above the terrain: world eye height = ground(s.x, s.z) + s.alt.
// i.lift > 0 climbs, i.turn > 0 yaws clockwise, i.tilt > 0 pitches up.
// s.bank > 0 means rolled to the right (strafe right / turn right).

const PI = Math.PI;
const TAU = PI * 2;
const LIMIT = 2998, EAST = 3998;
const ALT_MIN = 2.5;
const ALT_MAX = 3200;
const PITCH_MAX = 1.5;
const SUBSTEP = 1 / 30;
const MAX_DT = 0.25;

const CRUISE = 18; // m/s near the ground, scales up with altitude
const STRAFE = 0.8; // fraction of cruise speed
const CLIMB = 7; // m/s near the ground, scales up with altitude
const BOOST_GAIN = 2.2; // boost adds this multiple of cruise speed
const YAW_RATE = 1.9; // rad/s
const PITCH_RATE = 1.3; // rad/s
const BANK_STRAFE = 0.42; // rad
const BANK_TURN = 0.32; // rad
const BANK_MAX = 0.8; // rad
const BANK_SPRING = 8; // rad/s, critically damped
const LOOKAHEAD = 0.6; // seconds of terrain anticipation

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

const num = (v, d) => {
  v = +v;
  return v === v && v !== Infinity && v !== -Infinity ? v : d;
};

const axis = (v) => clamp(num(v, 0), -1, 1);

const wrap = (a) => a - TAU * Math.floor((a + PI) / TAU);

const differs = (a, b, eps) => !(Math.abs(a - b) <= eps);

const elev = (ground, x, z) => (typeof ground === 'function' ? num(ground(x, z), 0) : 0);

export function createFPV() {
  let vx = 0;
  let vy = 0;
  let vz = 0;
  let yawRate = 0;
  let lastYaw = NaN;
  let turnInput = 0;
  let pitchRate = 0;
  let bank = 0;
  let bankVel = 0;
  let boost = 0;
  let lag = 0; // terrain elevation change not yet followed by the drone
  let g0 = 0; // terrain elevation under the drone
  let lx = NaN;
  let lz = NaN;
  let gfn = null;

  function sanitize(s) {
    s.x = clamp(num(s.x, 0), -EAST, EAST);
    s.z = clamp(num(s.z, 0), -LIMIT, LIMIT);
    s.alt = clamp(num(s.alt, 40), ALT_MIN, ALT_MAX);
    s.yaw = wrap(num(s.yaw, 0));
    s.pitch = clamp(num(s.pitch, 0), -PITCH_MAX, PITCH_MAX);
  }

  function reset(s) {
    vx = vy = vz = 0;
    yawRate = pitchRate = turnInput = 0;
    lastYaw = NaN;
    bank = bankVel = 0;
    boost = 0;
    lag = 0;
    g0 = 0;
    lx = lz = NaN;
    gfn = null;
    if (s && typeof s === 'object') {
      sanitize(s);
      s.bank = 0;
      s.speed = 0;
    }
    return s;
  }

  function substep(h, s, f, d, u, run, turn, tilt, ground) {
    // Look: smoothed yaw and pitch rates, soft pitch limits.
    const lookK = 1 - Math.exp(-h * 14);
    yawRate += (turn * YAW_RATE - yawRate) * lookK;
    pitchRate += (tilt * PITCH_RATE - pitchRate) * lookK;
    pitchRate = clamp(pitchRate, (-PITCH_MAX - s.pitch) * 10, (PITCH_MAX - s.pitch) * 10);
    const yaw = wrap(s.yaw + yawRate * h);
    const pitch = clamp(s.pitch + pitchRate * h, -PITCH_MAX, PITCH_MAX);

    // Boost eases in and out; speeds grow with height so high flight stays lively.
    boost += ((run ? 1 : 0) - boost) * (1 - Math.exp(-h * 3.5));
    let alt = s.alt;
    const sc = Math.min(6, Math.sqrt(1 + alt / 60));
    const cruise = CRUISE * sc * (1 + BOOST_GAIN * boost);
    const strafe = cruise * STRAFE;
    const climb = CLIMB * sc * sc * (1 + 1.5 * boost);

    // Target velocity: forward along the view direction, strafe along the right vector, lift along world up.
    const sy = Math.sin(yaw);
    const cy = Math.cos(yaw);
    const sp = Math.sin(pitch);
    const cp = Math.cos(pitch);
    const tx = sy * cp * f * cruise + cy * d * strafe;
    const tz = -cy * cp * f * cruise + sy * d * strafe;
    const ty = sp * f * cruise + u * climb;

    // Smooth acceleration with input, automatic braking to a hover without it.
    const kh = 1 - Math.exp(-h * (f !== 0 || d !== 0 ? 3.4 : 2.4));
    const kv = 1 - Math.exp(-h * (f !== 0 || u !== 0 ? 4 : 3.2));
    vx += (tx - vx) * kh;
    vz += (tz - vz) * kh;
    vy += (ty - vy) * kv;

    // Soft world edges, floor and ceiling: velocity fades out as a limit approaches.
    vx = clamp(vx, (-EAST - s.x) * 4, (EAST - s.x) * 4);
    vz = clamp(vz, (-LIMIT - s.z) * 4, (LIMIT - s.z) * 4);
    vy = clamp(vy, (ALT_MIN - alt) * 5, (ALT_MAX - alt) * 5);

    const x = clamp(s.x + vx * h, -EAST, EAST);
    const z = clamp(s.z + vz * h, -LIMIT, LIMIT);
    alt += vy * h;

    // Elevation damping: hold world height when the terrain changes underneath,
    // then ease back to the commanded height above ground.
    if (x !== s.x || z !== s.z) {
      const g1 = elev(ground, x, z);
      const dg = g1 - g0;
      g0 = g1;
      alt -= dg;
      lag += dg;
    }

    // Anticipate rising terrain ahead and climb before reaching it.
    const hs = Math.sqrt(vx * vx + vz * vz);
    let rising = false;
    if (hs > 1 && typeof ground === 'function') {
      const px = clamp(x + vx * LOOKAHEAD, -EAST, EAST);
      const pz = clamp(z + vz * LOOKAHEAD, -LIMIT, LIMIT);
      const need = elev(ground, px, pz) + ALT_MIN - (g0 + alt);
      if (need > 0) {
        const b = need * (1 - Math.exp(-h * 5));
        alt += b;
        lag -= b;
        rising = true;
      }
    }

    // Follow the terrain quickly when low, lazily when high.
    if (!(rising && lag < 0)) {
      const tau = Math.min(6, 0.25 + Math.max(alt, ALT_MIN) / 50);
      const r = lag * (1 - Math.exp(-h / tau));
      alt += r;
      lag -= r;
    }

    if (alt < ALT_MIN) {
      if (lag > 0) lag = Math.max(0, lag - (ALT_MIN - alt));
      alt = ALT_MIN;
      if (vy < 0) vy = 0;
    } else if (alt > ALT_MAX) {
      if (lag < 0) lag = Math.min(0, lag + (alt - ALT_MAX));
      alt = ALT_MAX;
      if (vy > 0) vy = 0;
    }

    // Bank into strafes and turns with a critically damped spring.
    // A yaw change banks the drone only when it carries forward momentum.
    // Use the wrapped change to keep the horizon continuous across north.
    const along = (sy*vx-cy*vz)/cruise;
    const turnLean = clamp((yawRate+turnInput)/YAW_RATE,-1,1)*clamp(along,-1,1);
    const target = clamp(BANK_STRAFE * d + BANK_TURN * turnLean, -BANK_MAX, BANK_MAX);
    const e = Math.exp(-BANK_SPRING * h);
    const off = bank - target;
    const c = bankVel + BANK_SPRING * off;
    bank = target + (off + c * h) * e;
    bankVel = (bankVel - c * BANK_SPRING * h) * e;

    s.x = x;
    s.z = z;
    s.alt = alt;
    s.yaw = yaw;
    s.pitch = pitch;
  }

  function step(dt, s, i, ground) {
    if (!s || typeof s !== 'object') return false;

    const x0 = s.x;
    const z0 = s.z;
    const a0 = s.alt;
    const y0 = s.yaw;
    const p0 = s.pitch;
    const b0 = s.bank;

    sanitize(s);
    dt = Math.min(num(dt, 0), MAX_DT);

    if (dt > 0) {
      const inp = i || {};
      let f = axis(inp.forward);
      let d = axis(inp.side);
      let u = axis(inp.lift);
      const turn = axis(inp.turn);
      const tilt = axis(inp.tilt);
      const run = !!inp.run;
      const m = Math.sqrt(f * f + d * d + u * u);
      if (m > 1) {
        f /= m;
        d /= m;
        u /= m;
      }

      // Re-anchor the terrain reference after a teleport or a terrain swap.
      if (ground !== gfn || s.x !== lx || s.z !== lz) {
        gfn = ground;
        g0 = elev(ground, s.x, s.z);
        lag = 0;
      }

      turnInput=Number.isFinite(lastYaw)?wrap(s.yaw-lastYaw)/dt:0;
      const n = Math.max(1, Math.ceil(dt / SUBSTEP - 1e-9));
      const h = dt / n;
      for (let k = 0; k < n; k++) substep(h, s, f, d, u, run, turn, tilt, ground);

      // Settle completely once the pilot lets go, so hover is truly still.
      if (f === 0 && d === 0 && u === 0) {
        if (vx * vx + vy * vy + vz * vz < 0.0004) vx = vy = vz = 0;
        if (Math.abs(lag) < 1e-3) {
          s.alt = clamp(s.alt + lag, ALT_MIN, ALT_MAX);
          lag = 0;
        }
        if (turn === 0 && Math.abs(bank) < 1e-4 && Math.abs(bankVel) < 1e-4) bank = bankVel = 0;
      }
      if (turn === 0 && Math.abs(yawRate) < 1e-4) yawRate = 0;
      if (tilt === 0 && Math.abs(pitchRate) < 1e-4) pitchRate = 0;

      lastYaw = s.yaw;
      lx = s.x;
      lz = s.z;
    }

    s.bank = bank;
    s.speed = Math.sqrt(vx * vx + vy * vy + vz * vz);

    return (
      differs(s.x, x0, 1e-5) ||
      differs(s.z, z0, 1e-5) ||
      differs(s.alt, a0, 1e-5) ||
      differs(s.yaw, y0, 1e-6) ||
      differs(s.pitch, p0, 1e-6) ||
      differs(s.bank, b0, 1e-6)
    );
  }

  return { reset, step };
}

export default createFPV;
