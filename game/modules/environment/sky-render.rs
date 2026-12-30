//! Local WebGL2 renderer. WASM owns the solar model, the atmosphere, pass
//! order, targets and fragment programs. The browser binds existing scene
//! geometry and submits the requested draws on its one shared WebGL context.
//!
//! One atmosphere feeds everything that daylight touches: the colour of the
//! sun, the visible sky, the light of the sky on walls and ground, reflections
//! and the haze over distance. Single scattering with an isotropic estimate of
//! the higher orders, after the published sky view table method.
use std::f64::consts::PI;

#[link(wasm_import_module = "gpu")]
extern "C" {
    fn draw(pass: u32, width: u32, height: u32);
}

type V3 = [f64; 3];
fn ramp(a: f64, b: f64, x: f64) -> f64 {
    let t = ((x - a) / (b - a)).clamp(0., 1.);
    t * t * (3. - 2. * t)
}
fn mix(a: f64, b: f64, t: f64) -> f64 { a + t * (b - a) }
fn luma(c: V3) -> f64 { 0.2126*c[0] + 0.7152*c[1] + 0.0722*c[2] }
fn each(f: impl Fn(usize) -> f64) -> V3 { [f(0), f(1), f(2)] }

// Earth in kilometres, coefficients per kilometre at sea level.
const GROUND: f64 = 6360.;
const TOP: f64 = 6460.;
const EYE: f64 = GROUND + 0.26;
const RAYLEIGH: V3 = [5.802e-3, 13.558e-3, 33.1e-3];
const OZONE: V3 = [0.65e-3, 1.881e-3, 0.085e-3];
const AEROSOL: f64 = 3.996e-3;
const G: f64 = 0.78;
// Mean reflectance of a town seen from above: roofs, asphalt, lawns, trees.
const TOWN: V3 = [0.225, 0.2, 0.155];
const GREY: V3 = [0.95, 1., 1.06];

const TW: usize = 96;
const TH: usize = 24;
const MW: usize = 32;
const MH: usize = 12;
const SW: usize = 64;
const SH: usize = 64;

struct Air { haze: f64, trans: Vec<V3>, multi: Vec<V3> }
static mut AIR: Option<Air> = None;
static mut SKY: [f32; 40] = [0.; 40];
static mut TABLE: [u16; SW*SH*4] = [0; SW*SH*4];

struct Mix { ray: f64, mie: f64, o3: f64 }
fn mixture(r: f64, haze: f64) -> Mix {
    let h = (r - GROUND).max(0.);
    Mix { ray: (-h/8.).exp(), mie: haze*(-h/1.2).exp(), o3: (1. - (h-25.).abs()/15.).max(0.) }
}
fn extinction(m: &Mix) -> V3 { each(|i| RAYLEIGH[i]*m.ray + AEROSOL*1.11*m.mie + OZONE[i]*m.o3) }
fn to_top(r: f64, mu: f64) -> f64 { -r*mu + (r*r*(mu*mu-1.) + TOP*TOP).max(0.).sqrt() }
fn to_ground(r: f64, mu: f64) -> Option<f64> {
    let d = r*r*(mu*mu-1.) + GROUND*GROUND;
    if mu >= 0. || d < 0. { None } else { Some(-r*mu - d.sqrt()) }
}
fn sample(table: &[V3], w: usize, h: usize, u: f64, v: f64) -> V3 {
    let x = u.clamp(0., 1.)*(w-1) as f64;
    let y = v.clamp(0., 1.)*(h-1) as f64;
    let (i, j) = ((x as usize).min(w-2), (y as usize).min(h-2));
    let (a, b) = (x-i as f64, y-j as f64);
    each(|k| mix(mix(table[j*w+i][k], table[j*w+i+1][k], a),
                 mix(table[(j+1)*w+i][k], table[(j+1)*w+i+1][k], a), b))
}
// Cosines crowd around the horizon, where the light changes fastest.
fn mu_of(u: f64) -> f64 { let t = 2.*u-1.; t*t.abs() }
fn u_of(mu: f64) -> f64 { 0.5 + 0.5*mu.signum()*mu.abs().sqrt() }
fn h_of(v: f64) -> f64 { GROUND + (TOP-GROUND)*v*v }
fn v_of(r: f64) -> f64 { ((r-GROUND).max(0.)/(TOP-GROUND)).sqrt() }

impl Air {
    fn new(haze: f64) -> Air {
        let mut trans = vec![[0.; 3]; TW*TH];
        for j in 0..TH { for i in 0..TW {
            let r = h_of(j as f64/(TH-1) as f64).max(GROUND+0.01);
            let mu = mu_of(i as f64/(TW-1) as f64);
            if to_ground(r, mu).is_some() { continue; }
            let len = to_top(r, mu);
            let mut depth = [0.; 3];
            let n = 40;
            for k in 0..n {
                // Short steps near the eye, where the air is densest.
                let a = (k as f64/n as f64).powi(2)*len;
                let b = ((k+1) as f64/n as f64).powi(2)*len;
                let t = 0.5*(a+b);
                let e = extinction(&mixture((r*r + t*t + 2.*r*mu*t).sqrt(), haze));
                for c in 0..3 { depth[c] += e[c]*(b-a); }
            }
            trans[j*TW+i] = each(|c| (-depth[c]).exp());
        }}
        let mut air = Air { haze, trans, multi: vec![[0.; 3]; MW*MH] };
        let mut multi = vec![[0.; 3]; MW*MH];
        for j in 0..MH { for i in 0..MW {
            let r = h_of(j as f64/(MH-1) as f64).clamp(GROUND+0.01, TOP-0.1);
            let sun = mu_of(i as f64/(MW-1) as f64);
            let (mut second, mut again) = ([0.; 3], [0.; 3]);
            let (rows, cols, steps) = (8, 4, 12);
            for a in 0..rows { for b in 0..cols {
                let mu = 1. - 2.*(a as f64+0.5)/rows as f64;
                let phi = PI*(b as f64+0.5)/cols as f64;
                let hit = to_ground(r, mu);
                let len = hit.unwrap_or_else(|| to_top(r, mu));
                let across = (1.-mu*mu).sqrt()*(1.-sun*sun).max(0.).sqrt()*phi.cos();
                let mut seen = [1.; 3];
                for k in 0..steps {
                    let t0 = (k as f64/steps as f64).powi(2)*len;
                    let t1 = ((k+1) as f64/steps as f64).powi(2)*len;
                    let t = 0.5*(t0+t1);
                    let rr = (r*r + t*t + 2.*r*mu*t).sqrt();
                    let ms = (r*sun + t*(mu*sun + across))/rr;
                    let m = mixture(rr, haze);
                    let ext = extinction(&m);
                    let shine = air.sun(rr, ms);
                    for c in 0..3 {
                        let scat = RAYLEIGH[c]*m.ray + AEROSOL*m.mie;
                        let through = (-ext[c]*(t1-t0)).exp();
                        let amount = seen[c]*scat*(1.-through)/ext[c].max(1e-9);
                        second[c] += amount*shine[c]/(4.*PI);
                        again[c] += amount;
                        seen[c] *= through;
                    }
                }
                if hit.is_some() {
                    let ms = (r*sun + len*(mu*sun + across))/GROUND;
                    let shine = air.sun(GROUND+0.01, ms);
                    for c in 0..3 { second[c] += seen[c]*shine[c]*ms.max(0.)*TOWN[c]/PI; }
                }
            }}
            let n = (rows*cols) as f64;
            multi[j*MW+i] = each(|c| second[c]/n/(1.-(again[c]/n).min(0.98)));
        }}
        air.multi = multi;
        air
    }
    fn sun(&self, r: f64, mu: f64) -> V3 { sample(&self.trans, TW, TH, u_of(mu), v_of(r)) }
    // Radiance along a ray for one unit of sunlight above the atmosphere.
    fn radiance(&self, mu: f64, sun: f64, cos: f64, steps: usize) -> V3 {
        let r = EYE;
        let len = to_ground(r, mu).unwrap_or_else(|| to_top(r, mu));
        let pr = 3./(16.*PI)*(1.+cos*cos);
        let pm = 3./(8.*PI)*(1.-G*G)*(1.+cos*cos)/((2.+G*G)*(1.+G*G-2.*G*cos).powf(1.5));
        let mut out = [0.; 3];
        let mut seen = [1.; 3];
        for k in 0..steps {
            let t0 = (k as f64/steps as f64).powi(2)*len;
            let t1 = ((k+1) as f64/steps as f64).powi(2)*len;
            let t = 0.5*(t0+t1);
            let rr = (r*r + t*t + 2.*r*mu*t).sqrt();
            // cos is the angle between ray and sun, so no azimuth is needed here.
            let ms = (r*sun + t*cos)/rr;
            let m = mixture(rr, self.haze);
            let ext = extinction(&m);
            let shine = self.sun(rr, ms);
            let glow = sample(&self.multi, MW, MH, u_of(ms), v_of(rr));
            for c in 0..3 {
                let (a, b) = (RAYLEIGH[c]*m.ray, AEROSOL*m.mie);
                let source = shine[c]*(a*pr + b*pm) + glow[c]*(a+b);
                let through = (-ext[c]*(t1-t0)).exp();
                out[c] += seen[c]*source*(1.-through)/ext[c].max(1e-9);
                seen[c] *= through;
            }
        }
        out
    }
}
fn air() -> &'static Air {
    unsafe {
        let slot = &mut *std::ptr::addr_of_mut!(AIR);
        slot.get_or_insert_with(|| Air::new(1.55))
    }
}
// Even on a moonless night the sky over a small town is not black: its lamps
// colour the haze above the roofs, and the zenith keeps a trace of blue.
fn night_sky(mu: f64) -> V3 {
    let low = (-7.*mu.max(0.)).exp();
    [0.0150*low + 0.0040, 0.0140*low + 0.0062, 0.0140*low + 0.0125]
}

struct State { sun: f64, scale: V3, cloud: f64, night: f64, goal: f64, floor: V3 }
static mut STATE: State = State { sun: 1., scale: [1.; 3], cloud: 0., night: 0., goal: 1., floor: [0.; 3] };

// The day of the calendar. Without one (tests, older callers) it is a day in August and
// the moon stands opposite the sun.
struct Day { real: bool, dec: f64, noon: f64, moon: V3, lit: f64 }
static mut DAY: Day = Day { real: false, dec: 18.*PI/180., noon: 766., moon: [0., 1., 0.], lit: 1. };
// dec: declination of the sun in radians. noon: minute at which it stands in the south.
// x, y, z: direction to the moon. lit: lighted share of its disc.
#[no_mangle]
pub extern "C" fn calendar(dec: f32, noon: f32, x: f32, y: f32, z: f32, lit: f32) {
    unsafe { std::ptr::addr_of_mut!(DAY).write(Day { real: true, dec: dec as f64, noon: noon as f64, moon: [x as f64, y as f64, z as f64], lit: lit as f64 }); }
}

// Representative summer day at 44.45 N, 18.65 E. Local daylight-saving time.
// X east, Y up, Z south. The moon provides a little fill after twilight.
//
// cover is 0 to 1. The season travels in the same number, in whole steps of 2:
// cover + 2*n means n percent of winter (night.js packs it). In winter the sun
// keeps its hours, because the clock of the game is independent of the weather,
// but it climbs to 24 degrees at noon instead of 64, as on a day of December.
#[no_mangle]
pub extern "C" fn light(minutes: f32, cover: f32) -> *const f32 {
    let (minutes, packed) = (minutes as f64, cover as f64);
    let steps = (packed*0.5 + 1e-4).floor().clamp(0., 100.);
    let (winter, cover) = (steps*0.01, (packed - 2.*steps).clamp(0., 1.));
    let lat = 44.45_f64.to_radians();
    let day = unsafe { &*std::ptr::addr_of!(DAY) };
    let dec = day.dec;
    let ha = (minutes - day.noon) * (PI / 720.);
    let x = -ha.sin() * dec.cos();
    let y = lat.sin()*dec.sin() + lat.cos()*dec.cos()*ha.cos();
    let z = lat.sin()*dec.cos()*ha.cos() - lat.cos()*dec.sin();
    let low = if y > 0. && !day.real { y*(1. - 0.55*winter) } else { y };
    let wide = ((1.-low*low).max(0.)/(1.-y*y).max(1e-9)).sqrt();
    let (x, y, z) = (x*wide, low, z*wide);
    let golden = (1. - ramp(0.045, 0.36, y)) * ramp(-0.145, 0.015, y);
    let twilight = 1. - ramp(-0.16, 0.06, y);
    let lamps = (1. - ramp(-0.115, 0.094, y)).powf(1.25);
    let night = 1. - ramp(-0.172, -0.058, y);
    let cloud = ramp(0.37, 1., cover);
    // Fade the last sunlight before turning the shadow camera. There is no
    // visible flip of the shadow across the ground at civil twilight.
    let moon = 1. - ramp(-0.115, -0.046, y);
    let (mut a, mut b, mut c) = (mix(x, -x, moon), mix(y.max(0.048), 0.34-y*0.56, moon), mix(z, -z, moon));
    // With a calendar the moon stands where it stands. The sun has no light left at the
    // moment when the direction changes over.
    if day.real {
        let m = day.moon;
        (a, b, c) = if moon < 0.5 { (x, y.max(0.048), z) } else { (m[0], m[1].max(0.42), m[2]) };
    }
    let len = (a*a + b*b + c*c).sqrt().recip();
    let air = air();

    // Light of the whole sky on level ground, in units of raw sunlight.
    let mut up = [0.; 3];
    let (rows, cols) = (7, 6);
    for j in 0..rows { for i in 0..cols {
        let mu = ((j as f64+0.5)/rows as f64).sqrt();
        let phi = PI*(i as f64+0.5)/cols as f64;
        let cos = mu*y + ((1.-mu*mu)*(1.-y*y).max(0.)).sqrt()*phi.cos();
        let l = air.radiance(mu, y, cos, 14);
        for c in 0..3 { up[c] += l[c]*PI/(rows*cols) as f64; }
    }}
    // Dust over a town in August brightens the sky more than two scattering
    // orders do, and what it adds is nearly white.
    let grey = luma(up)*0.22;
    up = each(|i| 1.25*(up[i]*0.78 + grey*GREY[2-i]));
    let disc = ramp(-0.02, 0.05, y);
    let beam = air.sun(EYE, y.max(0.004)).map(|v| v*disc);

    // The exposure of a camera follows the light of the day, but not all the
    // way: noon stays the brightest hour and dusk stays dusk. Scale raw
    // sunlight so that the mean light on ground and walls meets this curve.
    // Lamps and signs then keep one brightness, whatever the hour.
    let deg = y.asin().to_degrees();
    const K: [(f64, f64); 9] = [(-18., 0.02), (-12., 0.045), (-8., 0.17), (-5., 0.62), (-2., 1.75),
        (1., 3.1), (6., 5.3), (18., 8.2), (90., 9.6)];
    let mut i = 0;
    while i < K.len()-2 && deg > K[i+1].0 { i += 1; }
    let t = ((deg-K[i].0)/(K[i+1].0-K[i].0)).clamp(0., 1.);
    let goal = mix(K[i].1.ln(), K[i+1].1.ln(), t).exp();
    let (level_part, wall_part) = (0.42*y.max(0.), 0.34*(1.-y*y).max(0.).sqrt());
    let mean = each(|i| up[i]*0.8 + beam[i]*(level_part + wall_part));
    // The camera also balances most of a colour cast away: evening light stays
    // warm, but a white wall does not turn orange.
    let bright = luma(mean).max(1e-9);
    // Red light of the higher orders is overestimated once the sun has set.
    let blue = 1. - ramp(-0.07, 0.01, y);
    let scale = each(|i| (goal/bright).min(90000.)*(bright/mean[i].max(1e-9)).powf(0.42).clamp(0.5, 2.2)*[1.-0.46*blue, 1.+0.03*blue, 1.+0.05*blue][i]);
    let shade = 1. - 0.9*cloud;
    // White walls of the drone film are nearly neutral in the afternoon sun.
    let mut strength = each(|i| beam[i]*scale[i]*shade*[1., 1., 1.05][i]);
    // Lit walls and streets throw the evening light at each other, which mixes
    // the orange of the sun and the blue of the sky before either is seen.
    let fade = 0.3*golden;
    let (warmth, cool) = (luma(strength), luma(each(|i| up[i]*scale[i])));
    strength = each(|i| mix(strength[i], warmth*[1.16, 0.97, 0.84][i], fade));
    up = each(|i| mix(up[i], cool/scale[i], fade*1.9));
    // Under a low sun most streets lie in the shade while the sky is still bright. A
    // camera opens up for them: the shade keeps its detail and the sun stays warm.
    let lift = 1. + 1.25*golden*(1.-night);
    up = up.map(|v| v*lift);
    let peak = strength[0].max(strength[1]).max(strength[2]).max(1e-6);
    up = each(|i| mix(up[i]*scale[i], goal*0.62*GREY[i], cloud*0.86));
    // Moonlight is only a little cooler than sunlight, never a blue wash.
    let up_there = if day.real { 0.85 + 0.35*day.lit*ramp(0.0, 0.42, day.moon[1]) } else { 1. };
    let moonlit = 1.45*night*(1.-ramp(-0.154, -0.112, y))*(1.-0.8*cloud)*up_there;
    // Starlight, airglow and the lamps of the town in the air: dark, but the eye still
    // finds the kerb. Fifty times less than below a street lamp. A low cloud and snow on
    // the ground throw the light of the lamps to and fro between them.
    let town = 1. + 0.55*cloud + 0.9*winter;
    let still = if day.real { let k = (8.20 + 1.60*day.lit*ramp(0., 0.4, day.moon[1]))*town; [0.040*k, 0.047*k, 0.064*k] } else { [0.110*town, 0.122*town, 0.150*town] };
    for i in 0..3 { up[i] += still[i]*night; }
    let cool_moon = if day.real { [0.70, 0.84, 1.] } else { [0.8, 0.88, 1.] };
    let colour = each(|i| mix(strength[i]/peak, cool_moon[i], if day.real { f64::from(moon >= 0.5) } else { ramp(0.35, 0.9, moon) }));
    let intensity = peak*(1.-moon) + moonlit;
    // Light returned by streets, roofs and lawns. Part of them lies in shadow.
    let level_sun = colour.map(|v| v*intensity*(b*len)*0.58);
    let down = each(|i| TOWN[i]*(level_sun[i] + up[i]));

    let warm = ramp(-0.033, 0.034, y);
    // Exposure for the tone curve of print.glsl, a little more after sunset.
    let gain = mix(1.72, 2.1, twilight);
    // Clouds see the sun longer than the street does: 1.8 km up it sets later and
    // its light has passed less haze, in the veil at 8 km later still. Film holds
    // back what would outshine the scene, as in sky().
    let shine = |km: f64, dip: f64| {
        let raw = air.sun(GROUND+km, y);
        let c = each(|i| raw[i]*scale[i]*ramp(-dip, -dip*0.2, y));
        let bend = 1./(1.+luma(c)/(goal*1.6 + 0.02));
        c.map(|v| v*bend)
    };
    let (low_cloud, high_cloud) = (shine(1.8, 0.05), shine(8., 0.095));
    let haze = 1. + 1.4*golden + 1.5*cloud + 1.8*twilight*(1.-night);
    unsafe {
        STATE = State { sun: y, scale, cloud, night, goal, floor: down };
        let f = |v: f64| v as f32;
        let out = [f(a*len), f(b*len), f(c*len), f(x), f(y), f(z),
            f(colour[0]), f(colour[1]), f(colour[2]), f(intensity),
            f(luma(up)), 1., f(gain), f(haze), f(golden), f(twilight),
            f(night), f(lamps), f(cloud), f(moon), f(luma(scale)),
            f(warm), f(minutes), f(cover),
            f(up[0]), f(up[1]), f(up[2]), f(down[0]), f(down[1]), f(down[2]),
            f(disc*shade), f(goal),
            f(low_cloud[0]), f(low_cloud[1]), f(low_cloud[2]),
            f(high_cloud[0]), f(high_cloud[1]), f(high_cloud[2]), f(winter), f(moonlit)];
        std::ptr::addr_of_mut!(SKY).write(out);
        std::ptr::addr_of!(SKY).cast()
    }
}

fn half(v: f64) -> u16 {
    let v = v.clamp(0., 65000.) as f32;
    if v < 6.2e-5 { return (v*16777216.) as u16; }
    let b = v.to_bits();
    ((((b >> 23) as i32 - 112) as u32) << 10 | (b >> 13) & 1023) as u16
}
// The sky around the last light(): azimuth from the sun (0 to pi, denser near
// it) by elevation (-90 to 90 degrees, denser at the horizon), RGBA16F. Below
// the horizon lies the lit ground of the town, for reflections and fill.
#[no_mangle]
pub extern "C" fn sky() -> *const u16 { sky_rows(SH as u32, SH as u32) }
// The same table in parts: count rows below the row top, from SH down to 0. All of
// it takes about 14 ms, too long for one frame while the clock of the game runs.
static mut BRIM: [V3; SW] = [[0.; 3]; SW];
#[no_mangle]
pub extern "C" fn sky_rows(top: u32, count: u32) -> *const u16 {
    let top = (top as usize).min(SH);
    let brim = unsafe { &mut *std::ptr::addr_of_mut!(BRIM) };
    let air = air();
    let s = unsafe { &*std::ptr::addr_of!(STATE) };
    let across = (1.-s.sun*s.sun).max(0.).sqrt();
    let cap = s.goal*1.15 + 0.04;
    // From the top down, so the rows below the horizon can reuse its colour.
    for j in (top.saturating_sub(count as usize)..top).rev() {
        let t = 2.*(j as f64)/(SH-1) as f64 - 1.;
        let e = t*t.abs()*PI*0.5;
        let mu = e.max(0.0012).sin();
        let low = night_sky(mu);
        // Overcast is a grey dome, about three times brighter overhead.
        let dome = s.goal*0.62*(0.42+0.86*mu)/PI;
        // The far plain takes the colour of the haze before it ends.
        let land = 1.-(e.min(0.)*9.).exp();
        for i in 0..SW {
            if e > 0. {
                let u = i as f64/(SW-1) as f64;
                let cos = mu*s.sun + (1.-mu*mu).sqrt()*across*(PI*u*u).cos();
                let raw = air.radiance(mu, s.sun, cos.clamp(-1., 1.), 16);
                let clear = each(|k| 1.6*raw[k]*s.scale[k]);
                // Film cannot hold the last glow over a dark town. Bend it
                // towards the brightness of the scene and keep its hue.
                let bend = 1./(1.+luma(clear)/cap);
                brim[i] = each(|k| mix(clear[k]*bend, dome*GREY[k], s.cloud*0.86) + low[k]*s.night);
            }
            let c = each(|k| mix(brim[i][k], s.floor[k]/PI, land));
            unsafe {
                let p = std::ptr::addr_of_mut!(TABLE).cast::<u16>().add((j*SW+i)*4);
                for k in 0..3 { p.add(k).write(half(c[k])); }
                p.add(3).write(0x3c00);
            }
        }
    }
    std::ptr::addr_of!(TABLE).cast()
}

fn source(pass: u32) -> &'static str {
    match pass {
        1 => include_str!("radiance.glsl"),
        2 => include_str!("diffusion.glsl"),
        4 => include_str!("scatter.glsl"),
        5 => include_str!("resolve.glsl"),
        6 => include_str!("fog.glsl"),
        7 => include_str!("ao.glsl"),
        8 => include_str!("print.glsl"),
        9 => include_str!("fxaa.glsl"),
        _ => "",
    }
}
#[no_mangle]
pub extern "C" fn code(pass: u32) -> *const u8 { source(pass).as_ptr() }
#[no_mangle]
pub extern "C" fn size(pass: u32) -> usize { source(pass).len() }

/// Pass order of one frame. The city and everything that depends on its depth
/// runs at the internal size, only the last step touches every screen pixel.
/// Flags: 1 full quality, 2 lamps or shafts in the air, 4 history, 8 edge filter.
#[no_mangle]
pub extern "C" fn render(width: u32, height: u32, display_w: u32, display_h: u32, flags: u32) {
    if width == 0 || height == 0 { return; }
    let submit = |pass, w: u32, h: u32, divisor| unsafe {
        draw(pass, w.div_ceil(divisor), h.div_ceil(divisor))
    };
    let small = if flags & 1 > 0 { 2 } else { 3 };
    submit(0, width, height, 1);
    submit(7, width, height, small);
    if flags & 2 > 0 { submit(6, width, height, small); }
    submit(5, width, height, 1);
    // Reproject into the display size, in linear light.
    if flags & 4 > 0 { submit(10, display_w, display_h, 1); }
    // One pyramid serves glare, the light meter and local tone mapping: five
    // steps down (11 to 15), three steps back up (24, 23, 22).
    for (pass, divisor) in [(11, 2), (12, 4), (13, 8), (14, 16), (15, 32), (24, 16), (23, 8), (22, 4)] {
        submit(pass, width, height, divisor);
    }
    submit(4, 1, 1, 1);
    submit(8, display_w, display_h, 1);
    if flags & 8 > 0 { submit(9, display_w, display_h, 1); }
}
