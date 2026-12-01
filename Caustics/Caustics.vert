// Caustics.vert
// Shallow-water surface.
// A few integer-frequency waves travel the sphere and close every 60s.
// QtQuick3D CustomMaterial. MAIN only.

VARYING vec3 vDirOS;
VARYING vec3 vWorldPos;

const float TAU = 6.28318530718;

void MAIN()
{
    vec3 p = VERTEX;
    float radius = max(length(p), 0.00001);
    vec3 d = p / radius;
    float t = (uTime - 1.0) * (TAU / 3599.0);

    float wave =
        sin(d.x * 8.0 + t) * 0.012 +
        sin(d.z * 7.0 - 2.0 * t) * 0.009 +
        sin(d.y * 6.0 + t) * 0.006;

    vec3 displaced = d * (radius * max(0.94, 1.0 + wave));

    VERTEX = displaced;
    vDirOS = normalize(displaced);
    vWorldPos = (MODEL_MATRIX * vec4(displaced, 1.0)).xyz;
    POSITION = MODELVIEWPROJECTION_MATRIX * vec4(displaced, 1.0);
}
