// HolographicFoil.frag
// Trading-card foil. Hue shifts with a fake view angle built from the
// real facing term, the object-space direction, and a slow tilt.
// A diffraction grating breaks the rainbow into bands.
//
// Technical properties:
// - MAIN only; no custom uniforms beyond existing uTime.
// - No cube map. The view angle is the shaded normal against VIEW_VECTOR.
// - Fully cyclic when uTime jumps 3600 -> 1.

VARYING vec3 vDirOS;
VARYING vec3 vWorldPos;

const float TAU = 6.28318530718;

vec3 hsv2rgb(vec3 c)
{
    vec3 rgb = clamp(abs(mod(c.x * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
    return c.z * mix(vec3(1.0), rgb, c.y);
}

void MAIN()
{
    float t = (uTime - 1.0) * (TAU / 3599.0);
    vec3 d = normalize(vDirOS);
    vec3 N = normalize(NORMAL);
    vec3 V = normalize(VIEW_VECTOR);

    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float graze = pow(1.0 - ndv, 1.35);
    // Fake view angle: facing term, plus how the surface points at the camera,
    // plus a slow rock so the foil still crawls on a fixed camera.
    float fakeAngle = graze + 0.65 * dot(d, V) + 0.22 * sin(t);

    float phi = atan(d.z, d.x);
    float grating = sin(phi * 46.0 + d.y * 34.0 + fakeAngle * 16.0);
    float hue = fract(fakeAngle * 0.72 + 0.07 * grating + 0.04 * sin(2.0 * t));
    float sat = 0.45 + 0.4 * graze;
    vec3 rainbow = hsv2rgb(vec3(hue, sat, 1.0));
    vec3 silver = vec3(0.76, 0.79, 0.84);

    vec3 col = mix(silver, rainbow, 0.42 + 0.5 * graze);

    float diamond = abs(d.x) * 1.15 + abs(d.y) * 0.95;
    float gem = 1.0 - smoothstep(0.30, 0.345, diamond);
    float inner = 1.0 - smoothstep(0.14, 0.175, diamond);
    float ring = clamp(gem - inner, 0.0, 1.0);
    float core = inner;

    vec3 ink = vec3(0.06, 0.07, 0.11);
    col = mix(col, mix(ink, rainbow, 0.35), core * 0.85);
    col = mix(col, ink, ring);

    float band = pow(max(0.5 + 0.5 * sin(fakeAngle * 7.0 + phi * 2.0), 0.0), 6.0);
    col += rainbow * band * 0.28;
    col += vec3(1.0) * pow(graze, 2.2) * 0.12;

    float groove = 0.5 + 0.5 * sin(phi * 50.0 + d.y * 20.0);
    float heightField = groove * 0.15 + graze * 0.2;
    vec3 dx = dFdx(vWorldPos) + N * dFdx(heightField) * 0.8;
    vec3 dy = dFdy(vWorldPos) + N * dFdy(heightField) * 0.8;
    vec3 Nb = normalize(cross(dx, dy));
    if (dot(Nb, N) < 0.0)
        Nb = -Nb;
    NORMAL = normalize(mix(N, Nb, 0.65));

    BASE_COLOR = vec4(clamp(col, 0.0, 1.0), 1.0);
    EMISSIVE_COLOR = clamp(rainbow * (0.12 + 0.28 * graze + 0.15 * band), 0.0, 1.0);
    METALNESS = mix(0.72, 0.95, graze);
    ROUGHNESS = mix(0.22, 0.08, graze);
    SPECULAR_AMOUNT = 0.92;
}
