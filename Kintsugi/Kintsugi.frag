// Kintsugi.frag
// Ceramic sphere broken along high-contrast edges of a painted image.
// Gold fills those fissures and pulses gently over the 60s cycle.
//
// Technical properties:
// - MAIN only; no custom uniforms beyond existing uTime.
// - Edges come from the luminance gradient of the painted image.
// - Fully cyclic when uTime jumps 3600 -> 1.
// - No texture, history buffer, or QML changes.

VARYING vec3 vDirOS;
VARYING vec3 vWorldPos;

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

    float nx00 = mix(n000, n100, f.x);
    float nx10 = mix(n010, n110, f.x);
    float nx01 = mix(n001, n101, f.x);
    float nx11 = mix(n011, n111, f.x);
    return mix(mix(nx00, nx10, f.y), mix(nx01, nx11, f.y), f.z);
}

vec3 paint(vec3 d)
{
    vec3 cream = vec3(0.94, 0.90, 0.82);
    vec3 indigo = vec3(0.06, 0.08, 0.18);
    vec3 seal = vec3(0.66, 0.10, 0.12);

    float horizon = d.y + 0.09 * sin(d.x * 5.0) + 0.04 * sin(d.z * 7.0);
    vec3 col = mix(indigo, cream, smoothstep(-0.015, 0.015, horizon));

    // Cream moon sitting in the dark ground so the rim stays high-contrast.
    vec3 moonC = normalize(vec3(0.36, -0.58, 0.68));
    float moon = acos(clamp(dot(d, moonC), -1.0, 1.0));
    col = mix(col, cream, 1.0 - smoothstep(0.30, 0.325, moon));

    // Indigo branch across the cream sky.
    float branch = abs(d.x + 0.16 * sin(d.y * 7.0) + 0.18);
    float inSky = smoothstep(0.0, 0.12, horizon);
    col = mix(col, indigo, (1.0 - smoothstep(0.018, 0.032, branch)) * inSky);

    vec3 stampC = normalize(vec3(-0.48, -0.32, 0.62));
    float stamp = acos(clamp(dot(d, stampC), -1.0, 1.0));
    col = mix(col, seal, 1.0 - smoothstep(0.14, 0.158, stamp));

    return col;
}

float luma(vec3 c)
{
    return dot(c, vec3(0.299, 0.587, 0.114));
}

void tangent(vec3 d, out vec3 tx, out vec3 ty)
{
    vec3 up = abs(d.y) > 0.92 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
    tx = normalize(cross(up, d));
    ty = cross(d, tx);
}

void MAIN()
{
    float t = (uTime - 1.0) * (TAU / 3599.0);
    vec3 d = normalize(vDirOS);
    vec3 tx;
    vec3 ty;
    tangent(d, tx, ty);

    vec3 ceramic = paint(d);
    float grain = noise3(d * 18.0);
    ceramic *= 0.94 + 0.08 * grain;

    // Luminance gradient in the tangent plane. Cracks follow its ridge.
    float e = 0.03;
    float lL = luma(paint(normalize(d - tx * e)));
    float lR = luma(paint(normalize(d + tx * e)));
    float lD = luma(paint(normalize(d - ty * e)));
    float lU = luma(paint(normalize(d + ty * e)));
    float contrast = length(vec2(lR - lL, lU - lD));

    float seam = smoothstep(0.08, 0.20, contrast);
    float vein = 1.0 - smoothstep(0.0, 0.05, abs(noise3(d * 5.5) - 0.55));
    vein *= smoothstep(0.025, 0.11, contrast);
    float crack = clamp(max(seam, vein * 0.9), 0.0, 1.0);

    float fissure = smoothstep(0.12, 0.26, contrast);
    vec3 col = mix(ceramic, ceramic * 0.32, fissure * 0.8);

    float pulse = 0.72 + 0.28 * (0.5 + 0.5 * sin(2.0 * t));
    vec3 goldDeep = vec3(0.58, 0.36, 0.08);
    vec3 goldBright = vec3(1.0, 0.80, 0.36) * (0.85 + 0.15 * pulse);
    vec3 gold = mix(goldDeep, goldBright, 0.55 + 0.45 * noise3(d * 22.0));
    col = mix(col, gold, crack);

    float heightField = crack * 0.85 - fissure * 0.25 + (grain - 0.5) * 0.08;
    vec3 N = normalize(NORMAL);
    vec3 dpdx = dFdx(vWorldPos);
    vec3 dpdy = dFdy(vWorldPos);
    vec3 dx = dpdx + N * dFdx(heightField) * 1.4;
    vec3 dy = dpdy + N * dFdy(heightField) * 1.4;
    vec3 Nb = normalize(cross(dx, dy));
    if (dot(Nb, N) < 0.0)
        Nb = -Nb;
    NORMAL = normalize(mix(N, Nb, 0.88));

    BASE_COLOR = vec4(clamp(col, 0.0, 1.0), 1.0);
    EMISSIVE_COLOR = clamp(vec3(1.0, 0.74, 0.28) * crack * (0.15 + 0.5 * pulse), 0.0, 1.0);
    METALNESS = mix(0.04, 0.88, crack);
    ROUGHNESS = mix(0.62, 0.22, crack);
    SPECULAR_AMOUNT = mix(0.32, 0.9, crack);
}
