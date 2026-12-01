// Origami.frag
// The painted image is sampled once per paper facet, so each fold is flat.
// Crease shadows darken the facet edges. Fine noise reads as paper fiber.
//
// Technical properties:
// - MAIN only; no custom uniforms beyond existing uTime.
// - FACET_STEPS must match Origami.vert.
// - Fully cyclic when uTime jumps 3600 -> 1.

VARYING vec3 vDirRawOS;
VARYING vec3 vWorldPos;

const float TAU = 6.28318530718;
const float FACET_STEPS = 4.0;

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

vec3 facetNormal(vec3 d)
{
    return normalize(floor(d * FACET_STEPS + 0.5));
}

vec3 foldedImage(vec3 n)
{
    vec3 sky = vec3(0.86, 0.42, 0.36);
    vec3 mountain = vec3(0.15, 0.22, 0.40);
    vec3 sun = vec3(0.96, 0.78, 0.40);
    vec3 snow = vec3(0.95, 0.94, 0.90);

    vec3 col = mix(mountain, sky, smoothstep(-0.08, 0.04, n.y));

    vec3 sunC = normalize(vec3(-0.4, 0.62, 0.48));
    float sunMask = 1.0 - smoothstep(0.16, 0.22, acos(clamp(dot(n, sunC), -1.0, 1.0)));
    col = mix(col, sun, sunMask);

    float peak = 1.0 - smoothstep(0.0, 0.03, abs(n.x) * 0.85 - (n.y + 0.42));
    peak *= 1.0 - smoothstep(0.02, 0.16, n.y);
    peak *= smoothstep(-0.55, -0.2, n.y);
    col = mix(col, mountain, peak);
    col = mix(col, snow, peak * smoothstep(-0.08, 0.06, n.y));
    return col;
}

void MAIN()
{
    float t = (uTime - 1.0) * (TAU / 3599.0);
    vec3 d = normalize(vDirRawOS);
    vec3 n = facetNormal(d);

    vec3 col = foldedImage(n);

    float fiber = noise3(d * 26.0);
    float tooth = noise3(d.yzx * 54.0);
    col *= 0.90 + 0.08 * fiber + 0.04 * tooth;

    // Farther from the facet center, the sheet turns away from the light.
    float edge = length(d - n);
    float breathe = 0.92 + 0.08 * sin(t);
    col *= mix(1.0, 0.52, smoothstep(0.04, 0.46, edge)) * breathe;

    float facetId = dot(floor(d * FACET_STEPS + 0.5), vec3(1.0, 2.0, 4.0));
    float crease = smoothstep(0.0, 0.025, fwidth(facetId));
    col = mix(col, col * vec3(0.42, 0.36, 0.30), clamp(crease, 0.0, 1.0));

    float heightField = (1.0 - smoothstep(0.0, 0.4, edge)) * 0.4 + fiber * 0.05 - crease * 0.2;
    vec3 N = normalize(NORMAL);
    vec3 dx = dFdx(vWorldPos) + N * dFdx(heightField) * 1.1;
    vec3 dy = dFdy(vWorldPos) + N * dFdy(heightField) * 1.1;
    vec3 Nb = normalize(cross(dx, dy));
    if (dot(Nb, N) < 0.0)
        Nb = -Nb;
    NORMAL = normalize(mix(N, Nb, 0.75));

    BASE_COLOR = vec4(clamp(col, 0.0, 1.0), 1.0);
    METALNESS = 0.0;
    ROUGHNESS = 0.86;
    SPECULAR_AMOUNT = 0.22;
}
