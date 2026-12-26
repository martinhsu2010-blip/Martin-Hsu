// T-046 stage 1: the look of the sea, only with ?north=1. The sheet of ../water.js stays as it is; of its shader the part that makes
// waves, reflection and colour is exchanged: trains of waves from forty metres down to half a metre, each fading out where it
// would be finer than a pixel (what is lost makes the glitter wider and the far sea calmer), gusts, the sky from horizon to zenith,
// and water that is dark blue where it is deep. Shore, lagoon and river mouth go on from there as before.
import { PORT, SHIP, CRANES } from './plan.js';

const FROM = 'float w1 = sin(', TO = 'col += uSunColor * spec * 1.65;';
const f = v => { const s = String(+v.toFixed(5)); return /\./.test(s) ? s : s + '.0'; };
// The long ones [length m, direction in degrees, slope]: the wind blows onto the coast from the north-west, the swell comes round the cape.
const WAVES = [[47, 58, 0.020], [31, 97, 0.018], [19.7, 24, 0.022], [12.1, 73, 0.024]];
// The short ones: noise that drifts, stretched along its crests [cell m, direction, stretch, slope, speed].
const CHOP = [[5.6, 66, 2.1, 0.105, 1.5], [2.7, 31, 1.9, 0.12, 1.1], [1.3, 104, 1.7, 0.13, 0.8], [0.62, 52, 1.5, 0.12, 0.55]];
const NOISE = /* glsl */`
// Value noise with its slope: x the value, yz the slope per cell.
vec3 slopeNoise(vec2 p) { vec2 i = floor(p), f = p - i, u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0), du = 30.0 * f * f * (f * (f - 2.0) + 1.0); float a = hash21(i), b = hash21(i + vec2(1.0, 0.0)), c = hash21(i + vec2(0.0, 1.0)), d = hash21(i + vec2(1.0, 1.0)); return vec3(a + (b - a) * u.x + (c - a) * u.y + (a - b - c + d) * u.x * u.y, du * (vec2(b - a, c - a) + (a - b - c + d) * u.yx)); }
`;

function waves(low) {
    const swell = (low ? WAVES.slice(0, 3) : WAVES).map(([l, deg, s], i) => { const k = 2 * Math.PI / l, a = deg * Math.PI / 180; return `    { vec2 d = vec2(${f(Math.cos(a))}, ${f(Math.sin(a))}); float q = (abs(dot(px, d)) + abs(dot(py, d))) * ${f(k)}, a = exp(-q * q * 0.22), h = dot(wp, d) * ${f(k)} - t * ${f(Math.sqrt(9.81 * k) * 0.8)} + ${f(i * 2.4)}, s = ${f(s)} * (0.45 + 1.1 * vnoise(p * ${f(0.21 / l)} + ${f(i * 7.3)})); sl += d * (s * a * cos(h)); lost += s * s * 0.5 * (1.0 - a * a); swell += 0.10 * a * sin(h); }`; });
    const chop = (low ? CHOP.slice(0, 3) : CHOP).map(([l, deg, long, s, v], i) => { const a = deg * Math.PI / 180, c = Math.cos(a), z = Math.sin(a); return `    { vec2 d = vec2(${f(c)}, ${f(z)}), e = vec2(${f(-z)}, ${f(c)}); vec2 g = vec2(dot(wp, d) - t * ${f(v)}, dot(wp, e) * ${f(1 / long)}) * ${f(1 / l)}; float q = (abs(dot(px, d)) + abs(dot(py, d)) + 0.5 * (abs(dot(px, e)) + abs(dot(py, e)))) * ${f(1 / l)}, a = 1.0 / (1.0 + q * q * 5.0), s = ${f(s)} * fine; vec3 n = slopeNoise(g + ${f(i * 13.7)}); sl += (d * n.y + e * n.z * ${f(1 / long)}) * (s * a); lost += s * s * 0.42 * (1.0 - a * a);${i < 2 ? ' swell += (n.x - 0.5) * 0.35 * a;' : ''} }`; });
    return /* glsl */`
    vec3 toEye = cameraPosition - vWorldPos; float dist = length(toEye); vec3 V = toEye / max(dist, 0.001);
    vec2 px = dFdx(p), py = dFdy(p), sl = vec2(0.0); float lost = 0.0, swell = 0.5;
    vec2 wp = p + 5.0 * vec2(sin(p.y * 0.021 + t * 0.05), sin(p.x * 0.017 - t * 0.04)) + 1.1 * vec2(sin(p.y * 0.13 + 0.6 * sin(p.x * 0.05)), sin(p.x * 0.11 + 1.7));
    float gust = vnoise(p * 0.0085 + vec2(t * 0.012, 0.0)) * 0.6 + vnoise(p * vec2(0.031, 0.022) - vec2(t * 0.02, 3.0)) * 0.4;
    float fine = 0.40 + 1.0 * smoothstep(0.22, 0.78, gust);
${[...swell, ...chop].join('\n')}
    vec3 N = normalize(vec3(-sl.x, 1.0, -sl.y));
    float NV = max(dot(N, V), 0.02), rough = sqrt(lost + 0.0006);
    // A rough sea seen flat shows the fronts of its waves: it mirrors less than a smooth one.
    float fresnel = 0.02 + 0.98 * pow(1.0 - NV, 5.0 * exp(-2.4 * rough)) / (1.0 + 22.0 * pow(rough, 1.5));
    vec3 waterCol = mix(vec3(0.040, 0.270, 0.270), vec3(0.012, 0.125, 0.185), 1.0 - exp(-vDepth / 2.5));
    waterCol = mix(waterCol, vec3(0.0050, 0.048, 0.094), 1.0 - exp(-vDepth / 8.0));
    float dayLight = 0.10 + 0.95 * smoothstep(-0.05, 0.75, uSunDir.y) * (1.0 - uSeaNight);
    vec3 baseWater = waterCol * (0.80 + 0.40 * clamp(swell, 0.0, 1.0)) * dayLight * (0.90 + 0.20 * gust);
    baseWater += vec3(0.006, 0.050, 0.055) * dayLight * pow(max(0.0, dot(V, -normalize(vec3(uSunDir.x, 0.0, uSunDir.z)))) * 0.5 + 0.5, 3.0) * clamp((swell - 0.45) * 2.0, 0.0, 1.0);
    vec3 R = reflect(-V, N); float up = clamp(abs(R.y) + rough * 0.55, 0.0, 1.0);
    vec3 reflCol = mix(uSeaHorizon, uSeaZenith, 1.0 - pow(1.0 - up, 3.4));
    // At night the lamps of the port stand in the water: where the mirrored ray meets the front of the quay, with the cranes brighter.
    if (uSeaNight > 0.02 && p.y < ${f(PORT.face)} && p.y > ${f(PORT.face - 700)}) {
        float to = (${f(PORT.face)} - p.y) / max(R.z, 0.02), hx = p.x + R.x * to, hy = abs(R.y) * to, lamps = 0.16; if (R.z > 0.02) {
${CRANES.map(c => `            lamps += exp(-pow((hx - ${f(c.x)}) / 15.0, 2.0));`).join('\n')}
            lamps *= smoothstep(${f(PORT.x0 - 12)}, ${f(PORT.x0 + 12)}, hx) * (1.0 - smoothstep(${f(PORT.x1 - 12)}, ${f(PORT.x1 + 12)}, hx)) * smoothstep(1.0, 5.0, hy) * exp(-hy * 0.032);
            if (p.y < ${f(SHIP.z)}) lamps *= mix(1.0, smoothstep(12.0, 22.0, hy), smoothstep(${f(SHIP.x - 4)}, ${f(SHIP.x + 6)}, hx) * (1.0 - smoothstep(${f(SHIP.x + SHIP.L - 6)}, ${f(SHIP.x + SHIP.L + 4)}, hx)));
            reflCol += vec3(1.0, 0.62, 0.30) * (lamps * uSeaNight * 0.75);
        }
    }
    vec3 col = mix(baseWater, reflCol, clamp(fresnel, 0.0, 0.92));
    vec3 H = normalize(uSunDir + V); float NH = max(dot(N, H), 0.0), m2 = max(lost + 0.0011, 0.0011), tan2 = (1.0 - NH * NH) / max(NH * NH, 0.001);
    float spec = exp(-tan2 / (2.0 * m2)) / (m2 * 40.0) * smoothstep(-0.02, 0.10, uSunDir.y);
    col += uSunColor * min(spec, 9.0) * (0.035 + 0.55 * fresnel) * uSeaSun;`;
}

export function improveSea(water, { sky = null, sunLight = null, scene = null, low = false } = {}) {
    const m = water.meshes?.sea?.material; if (!m) return false; let s = m.fragmentShader; const a = s.indexOf(FROM), b = s.indexOf(TO);
    if (a < 0 || b < a || !s.includes('uniform float uTime') || !s.includes('mix(0.62, 0.94, smoothstep(0.0, 8.0, vDepth))')) { console.warn('north: the shader of the sea has changed'); return false; }
    s = s.slice(0, a) + waves(low) + s.slice(b + TO.length); s = s.replace('void main() {', NOISE + 'void main() {').replace('uniform float uTime', 'uniform vec3 uSeaHorizon, uSeaZenith; uniform float uSeaNight, uSeaSun;\nuniform float uTime').replace('mix(0.62, 0.94, smoothstep(0.0, 8.0, vDepth))', 'mix(0.62, 0.985, smoothstep(0.0, 7.0, vDepth))');
    const U = m.uniforms, Colour = U.uSkyColor.value.constructor, H = U.uSeaHorizon = { value: new Colour(0.42, 0.52, 0.60) }, Z = U.uSeaZenith = { value: new Colour(0.09, 0.20, 0.42) }, N = U.uSeaNight = { value: 0 }, S = U.uSeaSun = { value: 1 }; m.fragmentShader = s; m.needsUpdate = true;
    const light = () => {      // the colours of the sky as it is now
        const y = U.uSunDir.value.y, day = Math.min(1, Math.max(0, (y + 0.10) / 0.45)); if (scene?.fog) H.value.copy(scene.fog.color).multiplyScalar(0.55 + 0.35 * day); else H.value.copy(U.uSkyColor.value).multiplyScalar(0.5 + 0.3 * day);
        Z.value.setRGB(0.010 + 0.075 * day, 0.014 + 0.165 * day, 0.030 + 0.34 * day); N.value = 1 - day; S.value = sunLight ? Math.min(1.4, sunLight.intensity / 3) : 1;
        if (sky?.look && sky.L) { const { look, L } = sky, c = 0.6 * look[L.cu], at = i => (look[L.z + i] * 0.75 + look[L.m + i] * 0.25) * (1 - c) + (look[L.lit + i] + look[L.shade + i]) / 2 * c; Z.value.setRGB(at(0), at(1), at(2)); }
    };
    const { update, prime } = water; water.update = (...v) => { update(...v); light(); }; water.prime = (...v) => { prime(...v); light(); }; light(); return true;
}
