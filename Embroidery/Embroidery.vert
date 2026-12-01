// Embroidery.vert
// Soft cloth on a sphere. Stitches themselves are drawn in the fragment.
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

    float cloth = sin(d.x * 6.0 + t) * sin(d.z * 5.0 - t) * 0.01;
    vec3 displaced = d * (radius * (1.0 + cloth));

    VERTEX = displaced;
    vDirOS = d;
    vWorldPos = (MODEL_MATRIX * vec4(displaced, 1.0)).xyz;
    POSITION = MODELVIEWPROJECTION_MATRIX * vec4(displaced, 1.0);
}
