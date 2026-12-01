// HolographicFoil.vert
// Flat card stock. Iridescence is view-dependent and lives in the fragment.
// QtQuick3D CustomMaterial. MAIN only.

VARYING vec3 vDirOS;
VARYING vec3 vWorldPos;

void MAIN()
{
    vec3 p = VERTEX;
    float radius = max(length(p), 0.00001);
    vec3 d = p / radius;

    VERTEX = p;
    vDirOS = d;
    vWorldPos = (MODEL_MATRIX * vec4(p, 1.0)).xyz;
    POSITION = MODELVIEWPROJECTION_MATRIX * vec4(p, 1.0);
}
