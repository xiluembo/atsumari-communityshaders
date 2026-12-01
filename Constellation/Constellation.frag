// Constellation.frag
// A hidden figure exists only as an edge field. Grid cells that land on
// those strong edges become stars, and neighboring stars are tied with
// thin lines. Flat sky stays empty.
//
// Technical properties:
// - MAIN only; no custom uniforms beyond existing uTime.
// - Four neighbor tests, not a search over every star.
// - Fully cyclic when uTime jumps 3600 -> 1.

VARYING vec3 vDirOS;

const float TAU = 6.28318530718;
const vec2 GRID = vec2(6.5, 8.0);

float hash21(vec2 p)
{
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float segDist(vec2 p, vec2 a, vec2 b)
{
    vec2 pa = p - a;
    vec2 ba = b - a;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0);
    return length(pa - ba * h);
}

float figure(vec2 p)
{
    float d = 8.0;
    d = min(d, segDist(p, vec2(-1.25, 0.15), vec2(-0.75, 0.55)));
    d = min(d, segDist(p, vec2(-0.75, 0.55), vec2(-0.25, 0.22)));
    d = min(d, segDist(p, vec2(-0.25, 0.22), vec2(0.30, 0.48)));
    d = min(d, segDist(p, vec2(0.30, 0.48), vec2(0.72, 0.12)));
    d = min(d, segDist(p, vec2(0.72, 0.12), vec2(1.05, -0.20)));
    d = min(d, segDist(p, vec2(1.05, -0.20), vec2(1.45, -0.48)));
    d = min(d, segDist(p, vec2(-1.25, 0.15), vec2(-0.25, 0.22)));

    d = min(d, segDist(p, vec2(-2.45, -0.15), vec2(-2.05, 0.28)));
    d = min(d, segDist(p, vec2(-2.05, 0.28), vec2(-1.62, -0.12)));
    d = min(d, segDist(p, vec2(-1.62, -0.12), vec2(-2.45, -0.15)));

    d = min(d, segDist(p, vec2(1.85, 0.35), vec2(2.25, 0.05)));
    d = min(d, segDist(p, vec2(2.25, 0.05), vec2(2.55, 0.42)));
    d = min(d, segDist(p, vec2(2.55, 0.42), vec2(1.85, 0.35)));
    return d;
}

float edgeAt(vec2 mapPos)
{
    return 1.0 - smoothstep(0.05, 0.13, figure(mapPos));
}

float starOn(vec2 id)
{
    vec2 center = (id + 0.5) / GRID;
    return step(0.55, edgeAt(center)) * step(0.2, hash21(id));
}

vec2 starPos(vec2 id)
{
    vec2 jitter = vec2(hash21(id + 2.2), hash21(id + 5.8)) - 0.5;
    return id + 0.5 + jitter * 0.4;
}

float linkTo(vec2 gv, vec2 id, vec2 from, float on, vec2 delta)
{
    vec2 nid = id + delta;
    float nOn = starOn(nid);
    if (on * nOn < 0.5)
        return 0.0;
    float d = segDist(gv, from, starPos(nid));
    return 1.0 - smoothstep(0.012, 0.022, d);
}

void MAIN()
{
    float t = (uTime - 1.0) * (TAU / 3599.0);
    vec3 d = normalize(vDirOS);
    float phi = atan(d.z, d.x);
    float lat = asin(clamp(d.y, -1.0, 1.0));

    vec3 col = vec3(0.012, 0.016, 0.045);
    col += vec3(0.03, 0.035, 0.06) * (0.5 + 0.5 * sin(d.x * 2.0 + d.y * 3.0));

    vec2 gv = vec2(phi, lat) * GRID;
    vec2 id = floor(gv);
    float on = starOn(id);
    vec2 at = starPos(id);
    float dist = length(gv - at);
    float h = hash21(id);
    float twinkle = 0.78 + 0.22 * sin(3.0 * t + h * TAU);

    float star = on * (1.0 - smoothstep(0.045, 0.09, dist));
    float spark = on * step(0.84, h);
    float crossArm = max(
        1.0 - smoothstep(0.012, 0.028, abs(gv.x - at.x)),
        1.0 - smoothstep(0.012, 0.028, abs(gv.y - at.y)));
    crossArm *= 1.0 - smoothstep(0.12, 0.24, dist);
    spark *= crossArm;

    float links =
        linkTo(gv, id, at, on, vec2(1.0, 0.0)) +
        linkTo(gv, id, at, on, vec2(0.0, 1.0)) +
        linkTo(gv, id, at, on, vec2(1.0, 1.0)) +
        linkTo(gv, id, at, on, vec2(1.0, -1.0));
    links = clamp(links, 0.0, 1.0);

    vec3 lineCol = vec3(0.45, 0.62, 0.95);
    vec3 starCol = vec3(0.96, 0.95, 0.88);
    col += lineCol * links * 0.8;
    col += starCol * star * twinkle;
    col += vec3(1.0, 0.96, 0.82) * spark;

    BASE_COLOR = vec4(clamp(col, 0.0, 1.0), 1.0);
    EMISSIVE_COLOR = clamp(lineCol * links * 0.45 + starCol * star * 0.7 * twinkle + spark, 0.0, 1.0);
    METALNESS = 0.0;
    ROUGHNESS = 0.7;
    SPECULAR_AMOUNT = 0.12;
}
