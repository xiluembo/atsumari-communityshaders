// Kintsugi.vert
// Repaired ceramic sphere:
// - shallow glaze undulation, silhouette stays round
// - object-space direction for seamless crack placement
// - world position exported for derivative bump
// QtQuick3D CustomMaterial. MAIN only.

VARYING vec3 vDirOS;
VARYING vec3 vWorldPos;

float hash11(float x)
{
    return fract(sin(x) * 43758.5453);
}

void MAIN()
{
    vec3 p = VERTEX;
    float radius = max(length(p), 0.00001);
    vec3 d = p / radius;

    float glaze =
        sin(d.x * 5.0 + d.y * 3.0) *
        sin(d.z * 4.0 + d.y * 2.0) * 0.012;
    float seed = dot(d, vec3(13.7, 51.2, 87.4));
    float chip = (hash11(floor(seed * 6.0)) - 0.5) * 0.008;

    float radial = max(0.95, 1.0 + glaze + chip);
    vec3 displaced = d * (radius * radial);

    VERTEX = displaced;
    vDirOS = d;
    vWorldPos = (MODEL_MATRIX * vec4(displaced, 1.0)).xyz;
    POSITION = MODELVIEWPROJECTION_MATRIX * vec4(displaced, 1.0);
}
