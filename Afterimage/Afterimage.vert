// Afterimage.vert
// Stable sphere. Trails are a fragment fake: there is no previous-frame sampler.
// QtQuick3D CustomMaterial. MAIN only.

VARYING vec3 vDirOS;

void MAIN()
{
    vec3 p = VERTEX;
    float radius = max(length(p), 0.00001);
    vec3 d = p / radius;

    VERTEX = p;
    vDirOS = d;
    POSITION = MODELVIEWPROJECTION_MATRIX * vec4(p, 1.0);
}
