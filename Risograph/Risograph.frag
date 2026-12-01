// Risograph.frag
// Two solid inks and one screened midtone, each sampled at its own offset
// so the layers never sit in register. Multiply-overprint on warm paper,
// plus object-space paper grain. Colors stay flat.
//
// Technical properties:
// - MAIN only; no custom uniforms beyond existing uTime.
// - Fully cyclic when uTime jumps 3600 -> 1.
// - No texture assets.

VARYING vec3 vDirOS;

const float TAU = 6.28318530718;

float hash13(vec3 p)
{
    p = fract(p * 0.1031);
    p += dot(p, p.zyx + 31.32);
    return fract((p.x + p.y) * p.z);
}

float noise3(vec3 p)
{
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float n000 = hash13(i);
    float n100 = hash13(i + vec3(1.0, 0.0, 0.0));
    float n010 = hash13(i + vec3(0.0, 1.0, 0.0));
    float n110 = hash13(i + vec3(1.0, 1.0, 0.0));
    float n001 = hash13(i + vec3(0.0, 0.0, 1.0));
    float n101 = hash13(i + vec3(1.0, 0.0, 1.0));
    float n011 = hash13(i + vec3(0.0, 1.0, 1.0));
    float n111 = hash13(i + vec3(1.0, 1.0, 1.0));
    return mix(
        mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
        mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
        f.z);
}

vec3 shiftDir(vec3 d, vec2 off)
{
    float phi = atan(d.z, d.x) + off.x;
    float lat = clamp(asin(clamp(d.y, -1.0, 1.0)) + off.y, -1.45, 1.45);
    float c = cos(lat);
    return vec3(c * cos(phi), sin(lat), c * sin(phi));
}

float inkCircle(vec3 d)
{
    vec3 c = normalize(vec3(0.2, 0.02, 0.86));
    float a = acos(clamp(dot(d, c), -1.0, 1.0));
    return 1.0 - smoothstep(0.40, 0.425, a);
}

float inkBand(vec3 d)
{
    float band = abs(d.y * 0.75 + d.x * 0.55 - 0.04);
    return 1.0 - smoothstep(0.09, 0.11, band);
}

float inkSpot(vec3 d)
{
    vec3 c = normalize(vec3(-0.42, 0.38, 0.62));
    float a = acos(clamp(dot(d, c), -1.0, 1.0));
    return 1.0 - smoothstep(0.20, 0.222, a);
}

float halftone(vec2 uv, float angle, float ink)
{
    float c = cos(angle);
    float s = sin(angle);
    vec2 q = vec2(c * uv.x - s * uv.y, s * uv.x + c * uv.y) * 34.0;
    float rad = mix(0.0, 0.72, clamp(ink, 0.0, 1.0));
    float dist = length(fract(q) - 0.5);
    float dotMask = 1.0 - smoothstep(rad, rad + 0.04, dist);
    return dotMask * step(0.04, ink);
}

void MAIN()
{
    float t = (uTime - 1.0) * (TAU / 3599.0);
    vec3 d = normalize(vDirOS);
    float phi = atan(d.z, d.x);
    float lat = asin(clamp(d.y, -1.0, 1.0));
    vec2 uv = vec2(phi, lat);

    // Constant bias plus a slow drift. Integer frequencies close the 60s loop.
    vec2 offPink = vec2(0.045, 0.012) + vec2(0.02 * sin(t), 0.016 * cos(t));
    vec2 offBlue = vec2(-0.038, 0.022) + vec2(-0.018 * sin(t), 0.02 * cos(2.0 * t));
    vec2 offYellow = vec2(0.012, -0.034) + vec2(0.016 * cos(t), -0.02 * sin(2.0 * t));

    float pinkInk = inkCircle(shiftDir(d, offPink));
    float blueInk = inkBand(shiftDir(d, offBlue));
    float yellowInk = inkSpot(shiftDir(d, offYellow)) * 0.62;

    float mP = halftone(uv + offPink, 0.2618, pinkInk);
    float mB = halftone(uv + offBlue, 1.3090, blueInk);
    float mY = halftone(uv + offYellow, 0.7854, yellowInk);

    vec3 paper = vec3(0.96, 0.93, 0.85);
    vec3 pink = vec3(0.95, 0.16, 0.40);
    vec3 blue = vec3(0.12, 0.34, 0.86);
    vec3 yellow = vec3(0.96, 0.76, 0.08);

    vec3 col = paper;
    col *= mix(vec3(1.0), pink, mP);
    col *= mix(vec3(1.0), blue, mB);
    col *= mix(vec3(1.0), yellow, mY);

    float grain = noise3(d * 70.0);
    col *= 0.93 + 0.09 * grain;

    BASE_COLOR = vec4(clamp(col, 0.0, 1.0), 1.0);
    METALNESS = 0.0;
    ROUGHNESS = 0.94;
    SPECULAR_AMOUNT = 0.08;
}
