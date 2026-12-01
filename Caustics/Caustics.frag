// Caustics.frag
// A small underwater scene, refracted by a moving surface,
// with dancing caustic lines added on top.
//
// Technical properties:
// - MAIN only; no custom uniforms beyond existing uTime.
// - Caustics are analytic ridges, not a photon loop.
// - Fully cyclic when uTime jumps 3600 -> 1.

VARYING vec3 vDirOS;
VARYING vec3 vWorldPos;

const float TAU = 6.28318530718;

void tangent(vec3 d, out vec3 tx, out vec3 ty)
{
    vec3 up = abs(d.y) > 0.92 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
    tx = normalize(cross(up, d));
    ty = cross(d, tx);
}

float causticWeb(vec3 d, float t)
{
    vec2 p = vec2(d.x * 7.0 + d.z * 2.5, d.y * 6.0 - d.z * 3.0);
    float a = sin(p.x + 2.0 * t) + sin(p.y * 1.3 - t) + sin((p.x + p.y) * 0.7 + 3.0 * t);
    float b = sin(p.x * 1.6 - t + 1.7) + sin(p.y * 1.15 + 2.0 * t) + sin((p.x - p.y) + t);
    float lines =
        pow(max(0.5 + 0.5 * sin(a * 3.0), 0.0), 10.0) +
        pow(max(0.5 + 0.5 * sin(b * 2.5 + 1.2), 0.0), 12.0);
    return lines;
}

vec3 submerged(vec3 d)
{
    vec3 deep = vec3(0.03, 0.16, 0.28);
    vec3 shallows = vec3(0.10, 0.42, 0.48);
    vec3 sand = vec3(0.72, 0.60, 0.40);
    vec3 kelp = vec3(0.05, 0.32, 0.22);
    vec3 coral = vec3(0.84, 0.32, 0.24);

    float floorMask = smoothstep(0.05, -0.25, d.y);
    vec3 col = mix(mix(deep, shallows, smoothstep(0.4, -0.1, d.y)), sand, floorMask);

    float blades = pow(0.5 + 0.5 * sin(d.x * 18.0 + d.y * 3.0), 18.0);
    blades *= smoothstep(0.2, -0.4, d.y);
    col = mix(col, kelp, blades * 0.85);

    vec3 coralC = normalize(vec3(0.15, -0.35, 0.8));
    float polyp = 1.0 - smoothstep(0.16, 0.2, acos(clamp(dot(d, coralC), -1.0, 1.0)));
    col = mix(col, coral, polyp);

    vec3 shellC = normalize(vec3(-0.45, -0.4, 0.55));
    float shell = 1.0 - smoothstep(0.10, 0.13, acos(clamp(dot(d, shellC), -1.0, 1.0)));
    col = mix(col, vec3(0.90, 0.86, 0.78), shell);

    return col;
}

void MAIN()
{
    float t = (uTime - 1.0) * (TAU / 3599.0);
    vec3 d = normalize(vDirOS);
    vec3 tx;
    vec3 ty;
    tangent(d, tx, ty);

    vec3 refr = normalize(
        d
        + tx * (0.05 * sin(d.y * 14.0 + 2.0 * t))
        + ty * (0.05 * sin(d.x * 12.0 - t)));

    vec3 col = submerged(refr);
    col = mix(col, vec3(0.05, 0.28, 0.38), 0.28);

    float web = causticWeb(d, t);
    vec3 light = vec3(0.75, 0.92, 0.85);
    col += light * web * 0.85;
    col = mix(col, light, clamp(web, 0.0, 1.0) * 0.25);

    float heightField =
        sin(d.x * 8.0 + t) * 0.5 +
        sin(d.z * 7.0 - 2.0 * t) * 0.35 +
        web * 0.4;
    vec3 N = normalize(NORMAL);
    vec3 dx = dFdx(vWorldPos) + N * dFdx(heightField) * 0.9;
    vec3 dy = dFdy(vWorldPos) + N * dFdy(heightField) * 0.9;
    vec3 Nb = normalize(cross(dx, dy));
    if (dot(Nb, N) < 0.0)
        Nb = -Nb;
    NORMAL = normalize(mix(N, Nb, 0.8));

    vec3 V = normalize(VIEW_VECTOR);
    float ndv = clamp(dot(NORMAL, V), 0.0, 1.0);
    col += vec3(0.85, 0.95, 1.0) * pow(1.0 - ndv, 3.0) * 0.18;

    BASE_COLOR = vec4(clamp(col, 0.0, 1.0), 1.0);
    EMISSIVE_COLOR = clamp(light * web * 0.35, 0.0, 1.0);
    METALNESS = 0.02;
    ROUGHNESS = 0.16;
    SPECULAR_AMOUNT = 0.72;
}
