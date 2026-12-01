// SnowGlobe.frag
// A toy winter scene under glass: vignette and fresnel rim, three snow
// layers that parallax with the view, and a slow fall that loops in 60s.
// The mesh sway comes from the vertex stage.
//
// Technical properties:
// - MAIN only; no custom uniforms beyond existing uTime.
// - Three unrolled flake layers, no particle buffer.
// - Fully cyclic when uTime jumps 3600 -> 1.

VARYING vec3 vDirOS;

const float TAU = 6.28318530718;

float hash21(vec2 p)
{
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float pine(vec2 p, vec2 base, float h, float w)
{
    vec2 q = p - base;
    float y = q.y / h;
    float halfW = w * (1.0 - y);
    float inTree = step(0.0, y) * step(y, 1.0);
    float body = 1.0 - smoothstep(0.0, 0.02, abs(q.x) - halfW);
    return body * inTree;
}

float box(vec2 p, vec2 c, vec2 b)
{
    vec2 q = abs(p - c) - b;
    return 1.0 - smoothstep(0.0, 0.02, max(q.x, q.y));
}

float flake(vec2 p)
{
    vec2 ip = floor(p);
    float keep = step(0.8, hash21(ip));
    vec2 f = fract(p) - 0.5;
    f -= (vec2(hash21(ip + 3.1), hash21(ip + 8.7)) - 0.5) * 0.2;
    float d1 = abs(f.y);
    float d2 = abs(f.x * 0.5 + f.y * 0.8660254);
    float d3 = abs(-f.x * 0.5 + f.y * 0.8660254);
    float arm = min(d1, min(d2, d3));
    float rays = (1.0 - smoothstep(0.012, 0.03, arm)) * (1.0 - smoothstep(0.12, 0.22, length(f)));
    float core = 1.0 - smoothstep(0.025, 0.05, length(f));
    return keep * clamp(max(rays, core), 0.0, 1.0);
}

void MAIN()
{
    float t = (uTime - 1.0) * (TAU / 3599.0);
    vec3 d = normalize(vDirOS);
    float phi = atan(d.z, d.x);
    float lat = asin(clamp(d.y, -1.0, 1.0));
    vec2 map = vec2(phi, lat);

    vec3 sky = vec3(0.58, 0.72, 0.86);
    vec3 snowGround = vec3(0.92, 0.94, 0.96);
    vec3 hill = vec3(0.86, 0.91, 0.94);
    vec3 pineCol = vec3(0.09, 0.28, 0.18);
    vec3 cabin = vec3(0.45, 0.24, 0.16);
    vec3 warm = vec3(1.0, 0.74, 0.38);

    float groundLine = -0.16 + 0.045 * sin(phi * 3.0);
    vec3 col = mix(sky, snowGround, smoothstep(0.02, -0.08, lat - groundLine));
    col = mix(col, hill, smoothstep(0.0, -0.06, lat - groundLine - 0.08) * 0.65);

    float trees =
        pine(map, vec2(-0.85, -0.22), 0.55, 0.16) +
        pine(map, vec2(-0.15, -0.18), 0.68, 0.18) +
        pine(map, vec2(0.95, -0.2), 0.5, 0.14);
    trees = clamp(trees, 0.0, 1.0);
    col = mix(col, pineCol, trees);

    float house = box(map, vec2(0.45, -0.28), vec2(0.14, 0.1));
    float roof = box(map, vec2(0.45, -0.16), vec2(0.18, 0.035));
    float window = box(map, vec2(0.45, -0.28), vec2(0.045, 0.04));
    col = mix(col, cabin, house);
    col = mix(col, snowGround, roof);
    col = mix(col, warm, window);

    vec3 N = normalize(NORMAL);
    vec3 V = normalize(VIEW_VECTOR);
    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float fres = pow(1.0 - ndv, 2.3);

    col = mix(col, vec3(0.80, 0.89, 0.96), fres * 0.7);
    col *= mix(1.0, 0.62, smoothstep(0.2, 0.9, fres));

    float turns = t / TAU;
    vec2 par = vec2(V.x, V.y);
    vec2 uv = map;
    float s0 = flake(uv * vec2(5.0, 7.0) + vec2(turns * 1.0, turns * 3.0) + par * 0.15);
    float s1 = flake(uv * vec2(8.0, 11.0) + vec2(turns * 2.0, turns * 5.0) + par * 0.45 + 19.0);
    float s2 = flake(uv * vec2(13.0, 17.0) + vec2(turns * 3.0, turns * 8.0) + par * 0.95 + 4.0);
    float snow = s0 * 0.3 + s1 * 0.55 + s2 * 0.85;
    float inside = 1.0 - smoothstep(0.5, 0.95, fres);
    col += vec3(0.95, 0.97, 1.0) * snow * inside;

    vec3 L = normalize(vec3(-0.25, 0.85, 0.4));
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), 90.0);
    col += vec3(0.88, 0.94, 1.0) * spec * 0.55;

    BASE_COLOR = vec4(clamp(col, 0.0, 1.0), 1.0);
    EMISSIVE_COLOR = clamp(warm * window * 0.65 + vec3(0.85, 0.9, 0.95) * snow * inside * 0.35, 0.0, 1.0);
    METALNESS = mix(0.02, 0.18, fres);
    ROUGHNESS = mix(0.28, 0.06, fres);
    SPECULAR_AMOUNT = mix(0.35, 0.85, fres);
}
