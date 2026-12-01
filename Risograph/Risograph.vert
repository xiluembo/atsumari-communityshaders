// Risograph.vert
// Printed sheet on a sphere.
// A faint paper cockle keeps the silhouette soft without bending the inks.
// QtQuick3D CustomMaterial. MAIN only.

VARYING vec3 vDirOS;

const float TAU = 6.28318530718;

void MAIN()
{
    vec3 p = VERTEX;
    float radius = max(length(p), 0.00001);
    vec3 d = p / radius;

    float t = (uTime - 1.0) * (TAU / 3599.0);
    float cockle =
        sin(d.x * 9.0 + t) * sin(d.y * 8.0) * sin(d.z * 7.0 + t) * 0.006;

    vec3 displaced = d * (radius * (1.0 + cockle));

    VERTEX = displaced;
    vDirOS = d;
    POSITION = MODELVIEWPROJECTION_MATRIX * vec4(displaced, 1.0);
}
