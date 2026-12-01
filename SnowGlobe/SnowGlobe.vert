// SnowGlobe.vert
// The whole globe rocks slowly around Y. One full sway every 30s,
// and the pose at uTime = 1 matches uTime = 3600.
// QtQuick3D CustomMaterial. MAIN only.

VARYING vec3 vDirOS;

const float TAU = 6.28318530718;

void MAIN()
{
    vec3 p = VERTEX;
    float t = (uTime - 1.0) * (TAU / 3599.0);
    float sway = sin(2.0 * t) * 0.12;
    float c = cos(sway);
    float s = sin(sway);
    vec3 rocked = vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z);

    float radius = max(length(rocked), 0.00001);
    vec3 d = rocked / radius;

    VERTEX = rocked;
    vDirOS = d;
    POSITION = MODELVIEWPROJECTION_MATRIX * vec4(rocked, 1.0);
}
