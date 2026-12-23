// T-034: the shaders of the sky. BASE, the sky without clouds and discs, is one function for the dome,
// the reflection map and the fog, so far land and towers fade into exactly the sky behind them.
// w2Sky (a Float32Array shared by reference with every fogged material), one vec4 per row:
//  0 horizon away from the sun, on (0: the plain fog colour)   1 middle, 1 when drawing straight to the screen
//  2 zenith, exposure / 0.6                                     3 horizon under the sun, halo
//  4 direction of the sun, strength of the glow above the horizon
//  5 the same direction along the ground (length 1), how much of the horizon it warms
//  6, 7, 8 the viewing direction of a pixel: per pixel right, per pixel up, of the corner
export const ROWS = 9;
const BASE = `
uniform vec4 w2Sky[ ${ROWS} ];
vec3 w2SkyBase( vec3 v ) {
    // Powers of ( 1 - 1.4 y ) instead of exponentials: this runs for every pixel in the fog.
    float y = max( v.y, 0.0 ), low = max( 1.0 - 1.4 * y, 0.0 );
    low *= low; low *= low;
    float a = min( 0.5 + ( 0.5 + 0.25 * y * y ) * dot( v.xz, w2Sky[ 5 ].xy ), 1.0 );
    a *= a;
    vec3 c = mix( mix( w2Sky[ 1 ].rgb, w2Sky[ 0 ].rgb, low * low ), w2Sky[ 2 ].rgb, smoothstep( 0.05, 0.62, y ) );
    // The warm light lies low around the sun and reaches a little higher right above it.
    // Higher up it pales towards white: orange straight into blue would turn pink.
    vec3 warm = w2Sky[ 3 ].rgb * ( vec3( 0.80, 1.55, 2.6 ) + vec3( 0.20, - 0.55, - 1.6 ) * low );
    c = mix( c, warm, a * a * low * w2Sky[ 5 ].z );
    float s = max( dot( v, w2Sky[ 4 ].xyz ), 0.0 );
    s *= s; s *= s; s *= s;
    return c + warm * ( w2Sky[ 4 ].w * s );
}`;

// What the fog of three's fragment shaders turns into: the sky behind the pixel. On phones without
// post-processing (row 1 w) it gets the tone curve here, because three mixes fog in after it.
// Row 0 w is 0 once the sky is disposed: the plain fog colour again.
export const fog = {
    pars: source => source.replace('#ifdef USE_FOG', `#ifdef USE_FOG
${BASE}
vec3 w2FogSky() {
    vec3 v = w2Sky[ 6 ].xyz * gl_FragCoord.x + w2Sky[ 7 ].xyz * gl_FragCoord.y + w2Sky[ 8 ].xyz;
    vec3 c = w2SkyBase( v * inversesqrt( max( dot( v, v ), 0.000001 ) ) );
    if ( w2Sky[ 1 ].w < 0.5 ) return c;
    c = mat3( 0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777 ) * ( c * w2Sky[ 2 ].w );
    c = ( c * ( c + 0.0245786 ) - 0.000090537 ) / ( c * ( 0.983729 * c + 0.4329510 ) + 0.238081 );
    c = clamp( mat3( 1.60475, - 0.10208, - 0.00327, - 0.53108, 1.10813, - 0.07276, - 0.07367, - 0.00605, 1.07602 ) * c, 0.0, 1.0 );
    vec3 a = sqrt( c ), b = sqrt( a );   // the sRGB curve without pow, at most 0.4 % off
    return max( 0.662002687 * a + 0.684122060 * b - 0.323583601 * sqrt( b ) - 0.0225411470 * c, 0.0 );
}`),
    mix: source => source.replace('gl_FragColor.rgb, fogColor, fogFactor', 'gl_FragColor.rgb, w2Sky[ 0 ].w < 0.5 || fogFactor < 0.015 ? fogColor : w2FogSky(), fogFactor')
};

export const DOME_VERT = `
varying vec3 vDir;
void main() {
    vDir = position;
    // Always at the far plane, round the camera.
    gl_Position = ( projectionMatrix * vec4( mat3( viewMatrix ) * position, 1.0 ) ).xyww;
}`;

// uLit, uShade: cloud colours; uKey: where their light comes from; uDisc: colour, strength of the sun disc; uMoon: direction, brightness;
// uCloud: cumulus, high clouds, storm, stars; uDrift: how far each layer has moved (whole tiles repeat).
export const DOME_FRAG = lite => `
uniform sampler2D uClouds;
uniform vec3 uLit, uShade, uKey;
uniform vec4 uDisc, uMoon, uCloud, uDrift;
varying vec3 vDir;
#include <common>
${BASE}
float dither() { return fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) - 0.5; }
vec3 hash3( vec3 p ) {
    p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) );
    p += dot( p, p.yxz + 33.33 );
    return fract( ( p.xxy + p.yxx ) * p.zyx );
}
// One star in some cells of a grid through which the view sphere passes, at least a pixel wide.
vec3 stars( vec3 v, float pixel ) {
    vec3 p = v * 46.0, id = floor( p ), h = hash3( id );
    if ( h.z < 0.62 ) return vec3( 0.0 );
    float d = length( p - id - 0.25 - 0.5 * fract( h * 57.31 ) );
    float bright = h.x * h.x; bright *= bright;
    return mix( vec3( 0.72, 0.83, 1.0 ), vec3( 1.0, 0.90, 0.76 ), h.y ) * ( ( 0.10 + 1.5 * bright ) * ( 1.0 - smoothstep( 0.35 * pixel, 1.3 * pixel, d ) ) );
}
// One row of cumulus: cover and the light on it. L: the light seen from the cloud (right, up, to the viewer).
// The strip has about as many texels as the screen has pixels, so it needs no smaller mip level (and shows no seam).
vec2 cumulus( vec2 uv, vec3 L, float amount, float fray ) {
    vec4 t = textureLod( uClouds, uv, 0.0 );
    vec2 n = t.gb * 2.0 - 1.004;
    float thick = t.r - ( 1.0 - amount ) + fray, round1 = dot( n, n ), cover = smoothstep( 0.0, 0.42, thick );
    // Against the sun a cloud glows where it is thin and where its lumps turn away, and is dark in the middle.
    float light = mix( 0.75 + 0.5 * round1 - 1.25 * smoothstep( 0.05, 0.75, thick ) + 0.85 * dot( n, L.xy ),
        dot( vec3( n, sqrt( max( 1.0 - round1, 0.0 ) ) ), L ), smoothstep( - 1.0, - 0.35, L.z ) );
    return vec2( cover, smoothstep( - 0.75, 0.95, light + fray * 0.8 ) );
}
void main() {
    vec3 v = normalize( vDir ), sky = w2SkyBase( v ), c = sky, sun = w2Sky[ 4 ].xyz;
    float y = max( v.y, 0.0 ), flat2 = max( length( v.xz ), 0.02 ), toSun = dot( v, sun );
    // How far apart two pixels look (derivatives have to stay outside the branches).
    vec3 across = fwidth( v );
    float m = dot( v, uMoon.xyz ), pixel = length( across );
    if ( uCloud.w > 0.0 && y > 0.02 ) c += stars( v, max( pixel * 25.0, 0.045 ) ) * ( uCloud.w * smoothstep( 0.02, 0.25, y ) );
    if ( uMoon.w > 0.0 && m > 0.85 ) {
        if ( m > 0.999 ) {
            vec3 q = v - uMoon.xyz;
            float edge = 0.03 * pixel, seas = textureLod( uClouds, vec2( dot( q, vec3( uMoon.z, 0.0, - uMoon.x ) ), q.y ) * 5.0 + 0.31, 1.0 ).a;
            c = mix( c, vec3( 0.95, 0.97, 0.92 ) * mix( 0.62, 1.05, smoothstep( 0.30, 0.62, seas ) ), uMoon.w * smoothstep( 0.99970 - edge, 0.99970 + edge, m ) );
        }
        float g = m * m; g *= g; g *= g; g *= g; g *= g;
        c += vec3( 0.16, 0.22, 0.36 ) * uMoon.w * ( 0.10 * g + 0.45 * pow( m, 900.0 ) );
    }
    float cover = 0.0;
    if ( uCloud.z > 0.0 ) {
        // Storm: a low, torn ceiling. The step towards the light shows its folds.
        vec2 p = v.xz / ( y + 0.20 );
        float broad = texture2D( uClouds, p * vec2( 0.050, 0.075 ) + uDrift.zw * 0.8 ).a;
        vec2 q = p * vec2( 0.15, 0.225 ) + uDrift.zw * 1.9 + broad * 0.10;
        float a = texture2D( uClouds, q ).a, b = texture2D( uClouds, q + normalize( sun.xz ) * 0.018 ).a;
        float folds = clamp( 0.52 + ( a - b ) * 1.7 + ( broad - 0.5 ) * 1.25, 0.0, 1.0 );
        c = mix( c, mix( mix( uShade, uLit, folds ), sky, exp( - 11.0 * y ) ), uCloud.z * smoothstep( 0.0, 0.10, y ) );
    }
    if ( uCloud.z < 0.99 && v.y > 0.0 ) {
        // Fair weather. One fetch of noise, on a plane far above, frays the cumulus and draws the high clouds;
        // waves gather those in long banks, bent by the same noise.
        vec2 p = v.xz / ( y + 0.16 );
        float fine = texture2D( uClouds, vec2( p.x * 0.62 + p.y * 0.25, p.y * 1.05 - p.x * 0.44 ) + uDrift.zw * 1.7 ).a - 0.5, fray = fine * 0.42;
        float banks = sin( p.x * 0.9 + p.y * 1.7 + fine * 1.6 + uDrift.z * 6.2831853 ) + sin( p.y * 0.8 - p.x * 2.3 + fine * 1.2 + 1.0 );
        float high = smoothstep( 0.52, 1.02, 0.47 + 0.14 * banks + 0.62 * fine + 0.25 * uCloud.y ) * smoothstep( 0.03, 0.30, y ) * uCloud.y * 1.5;
        // A little towards yellow: over the blue they would turn pink at sunset.
        c = mix( c, mix( uShade, uLit, 0.62 + 0.38 * max( toSun, 0.0 ) ) * vec3( 0.92, 1.10, 0.96 ), min( high, 0.85 ) );
        if ( y < 0.73 ) {
        vec2 flat1 = v.xz / flat2;
        float slope = y / flat2, ahead = dot( uKey.xz, flat1 );
        // 4 tiles round; 1 is 30 degrees up (an arc tangent, nearly).
        float round1 = atan( v.x, v.z ) * 0.63661977, up = 1.9098593 * slope / ( 1.0 + 0.28 * slope * slope );
        vec2 uv = vec2( round1, up );
        // The light seen from the cloud: to its right, above it, towards the viewer.
        vec3 L = normalize( vec3( uKey.x * flat1.y - uKey.z * flat1.x, 0.8 * ( uKey.y * flat2 - y * ahead ) + 0.35, - dot( uKey, v ) ) );
        // More clouds in one part of the sky, fewer in another; 5 and 3 tiles go round, so no view repeats.
        float some = 0.07 * sin( round1 * 1.5707963 + 0.8 ) + 0.05 * sin( round1 * 3.1415927 + uDrift.x * 6.2831853 );
        vec2 bend = vec2( fine * 0.012, fine * 0.02 );
        float s2 = max( toSun, 0.0 ), s4; s2 *= s2; s4 = s2 * s2;
        float glow = 0.5 * w2Sky[ 3 ].w * s4 * s4 * s2;
        // The near row first: where it covers the sky the far one is not fetched.
        vec2 near = vec2( 0.0 );
        ${lite ? '' : `if ( up > 0.16 && up < 1.55 ) {
            near = cumulus( uv * vec2( 0.75, 0.62 ) + bend * 1.6 + vec2( uDrift.y + 0.43, 0.0 ), L, uCloud.x - some, fray );
            near.x *= smoothstep( 0.16, 0.30, up ) * ( 1.0 - smoothstep( 1.35, 1.55, up ) );
        }`}
        if ( up < 0.8 && near.x < 0.98 ) {
            vec2 far = cumulus( uv * vec2( 1.25, 1.2 ) + bend + vec2( uDrift.x, 0.0 ), L, uCloud.x + some, fray );
            vec3 lit = mix( uShade, uLit, far.y ) + w2Sky[ 3 ].rgb * ( glow * ( 1.0 - far.x * 0.7 ) );
            cover = far.x * smoothstep( 0.0, 0.03, up ) * ( 1.0 - smoothstep( 0.70, 0.80, up ) );
            c = mix( c, mix( lit, sky, exp( - 11.0 * y ) * 0.8 ), cover * 0.95 );
        }
        c = mix( c, mix( uShade, uLit, near.y ) + w2Sky[ 3 ].rgb * ( glow * ( 1.0 - near.x * 0.7 ) ), near.x * 0.95 );
        cover = max( cover, near.x );
        }
    }
    // The disc of the sun with a soft edge, a tight halo in front of everything.
    if ( uDisc.w > 0.0 && toSun > 0.98 ) {
        float edge = 0.03 * pixel;
        c = mix( c, uDisc.rgb * 3.2, uDisc.w * ( 1.0 - 0.85 * cover ) * smoothstep( 0.99972 - edge, 0.99972 + edge, toSun ) );
        c += uDisc.rgb * ( uDisc.w * ( 1.0 - 0.5 * cover ) * 0.45 * pow( toSun, 700.0 ) );
    }
    c *= 1.0 + 0.012 * dither();
    gl_FragColor = vec4( c, 1.0 );
#include <tonemapping_fragment>
#include <colorspace_fragment>
#ifdef TONE_MAPPING
    gl_FragColor.rgb += dither() * 0.006;
#endif
}`;

// The reflection map: the same sky, the clouds as one even tone, the ground below.
export const ENV_VERT = DOME_VERT;
export const ENV_FRAG = `
uniform vec3 uLit, uShade, uGround;
uniform vec4 uCloud;
varying vec3 vDir;
${BASE}
void main() {
    vec3 v = normalize( vDir ), c = w2SkyBase( v );
    c = mix( c, mix( uShade, uLit, 0.6 ), uCloud.x * smoothstep( 0.02, 0.2, v.y ) );
    gl_FragColor = vec4( mix( c, uGround, smoothstep( 0.0, - 0.12, v.y ) ), 1.0 );
}`;
