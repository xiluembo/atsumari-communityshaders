// Origami.vert
// Fold a sphere into paper facets.
// Vertices of one cell land on a shared plane so the silhouette creases.
// Keep FACET_STEPS in sync with Origami.frag.
// QtQuick3D CustomMaterial. MAIN only.

VARYING vec3 vDirRawOS;
VARYING vec3 vWorldPos;

const float FACET_STEPS = 4.0;

vec3 facetNormal(vec3 d)
{
    vec3 s = floor(d * FACET_STEPS + 0.5);
    return normalize(s);
}

void MAIN()
{
    vec3 p = VERTEX;
    float radius = max(length(p), 0.00001);
    vec3 d = p / radius;
    vec3 n = facetNormal(d);

    // Tangent plane at the facet center. Edges lift into a paper face.
    vec3 folded = p - n * (dot(p, n) - radius);
    vec3 displaced = mix(p, folded, 0.8);

    VERTEX = displaced;
    vDirRawOS = d;
    vWorldPos = (MODEL_MATRIX * vec4(displaced, 1.0)).xyz;
    POSITION = MODELVIEWPROJECTION_MATRIX * vec4(displaced, 1.0);
}
