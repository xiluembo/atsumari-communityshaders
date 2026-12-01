// SlitScan.frag
// Each longitude column samples the moving picture at a different moment.
// Latitude bands add a dripping delay, so time falls in stripes.
//
// The host shader API has no feedback or history sampler. The slices are
// faked from spherical UV, a per-cell hash, and the existing uTime uniform.
//
// Technical properties:
// - MAIN only; no custom uniforms beyond existing uTime.
// - Fully cyclic when uTime jumps 3600 -> 1.

VARYING vec3 vDirOS;

const float TAU = 6.28318530718;

float hash21(vec2 p)
{
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float wrapped(float a)
{
    return atan(sin(a), cos(a));
}

float picture(float phi, float lat, float tt)
{
    float dx = wrapped(phi - tt);
    float dy = lat - 0.32 * sin(2.0 * tt);
    float blob = 1.0 - smoothstep(0.16, 0.23, length(vec2(dx * 0.9, dy)));

    float sweep = wrapped(phi * 2.0 - 3.0 * tt);
    float bar = 1.0 - smoothstep(0.035, 0.07, abs(sweep));
    bar *= 1.0 - smoothstep(0.45, 0.75, abs(lat));
    return max(blob, bar * 0.9);
}

void MAIN()
{
    float t = (uTime - 1.0) * (TAU / 3599.0);
    vec3 d = normalize(vDirOS);
    float phi = atan(d.z, d.x);
    float lat = asin(clamp(d.y, -1.0, 1.0));

    float colId = floor(phi * 7.0);
    float yWarp = lat + 0.07 * sin(phi * 3.0 + t);
    float bandId = floor(yWarp * 3.5);
    float drip = fract(yWarp * 3.5);
    float n = hash21(vec2(colId, bandId));

    // Column delay, band delay, and a drip that grows toward the bottom
    // of each band. The hash keeps neighboring slices from locking together.
    float tt = t - colId * 0.22 - bandId * 0.5 - drip * drip * 0.45 + (n - 0.5) * 0.3;
    float lum = picture(phi, lat, tt);

    float bandAlt = step(0.5, fract(bandId * 0.5));
    vec3 teal = vec3(0.05, 0.22, 0.28);
    vec3 rust = vec3(0.32, 0.12, 0.10);
    vec3 paper = vec3(0.96, 0.90, 0.72);

    vec3 col = mix(teal, rust, bandAlt);
    col *= 0.82 + 0.18 * n;
    col = mix(col, paper, lum);

    float sliceGap = 1.0 - smoothstep(0.0, 0.035, abs(fract(phi * 7.0)));
    col *= 1.0 - sliceGap * 0.28;

    float dripShade = smoothstep(0.65, 1.0, drip);
    col = mix(col, col * vec3(0.75, 0.85, 0.95), dripShade * 0.35);

    BASE_COLOR = vec4(clamp(col, 0.0, 1.0), 1.0);
    EMISSIVE_COLOR = clamp(paper * lum * 0.22, 0.0, 1.0);
    METALNESS = 0.0;
    ROUGHNESS = 0.55;
    SPECULAR_AMOUNT = 0.18;
}
