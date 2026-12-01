// Afterimage.frag
// Motion trails in offset cyan and magenta.
//
// The host API has no previous-frame sampler. Each ghost is the luminance
// of the moving glyph, read at an earlier time and at a UV shifted back
// along the glyph's velocity.
//
// Technical properties:
// - MAIN only; no custom uniforms beyond existing uTime.
// - Four unrolled samples, not a history loop.
// - Fully cyclic when uTime jumps 3600 -> 1.

VARYING vec3 vDirOS;

const float TAU = 6.28318530718;

float wrapped(float a)
{
    return atan(sin(a), cos(a));
}

float glyph(float phi, float lat, float tt)
{
    float dx = wrapped(phi - tt);
    float dy = lat - 0.28 * sin(2.0 * tt);
    float r = length(vec2(dx * 1.05, dy));
    float ring = 1.0 - smoothstep(0.02, 0.045, abs(r - 0.18));
    float core = (1.0 - smoothstep(0.1, 0.16, r)) * 0.45;
    return max(ring, core);
}

void MAIN()
{
    float t = (uTime - 1.0) * (TAU / 3599.0);
    vec3 d = normalize(vDirOS);
    float phi = atan(d.z, d.x);
    float lat = asin(clamp(d.y, -1.0, 1.0));

    // d/dt of the path (t, 0.28*sin(2t)) is (1, 0.56*cos(2t)).
    vec2 vel = vec2(1.0, 0.56 * cos(2.0 * t));
    vel /= max(length(vel), 0.001);

    float now = glyph(phi, lat, t);
    float mag = glyph(phi - vel.x * 0.08, lat - vel.y * 0.08, t - 0.32);
    float cyn = glyph(phi - vel.x * 0.16, lat - vel.y * 0.16, t - 0.68);
    float magFar = glyph(phi - vel.x * 0.24, lat - vel.y * 0.24, t - 1.05);

    vec3 bg = vec3(0.025, 0.02, 0.04);
    vec3 white = vec3(0.95, 0.95, 0.92);
    vec3 magenta = vec3(0.96, 0.18, 0.55);
    vec3 cyan = vec3(0.15, 0.86, 0.96);

    vec3 col = bg;
    col += cyan * cyn * 0.45;
    col += magenta * magFar * 0.28;
    col += magenta * mag * 0.7;
    col += white * now;

    BASE_COLOR = vec4(clamp(col, 0.0, 1.0), 1.0);
    EMISSIVE_COLOR = clamp(cyan * cyn * 0.35 + magenta * mag * 0.4 + white * now * 0.25, 0.0, 1.0);
    METALNESS = 0.0;
    ROUGHNESS = 0.4;
    SPECULAR_AMOUNT = 0.16;
}
