// Embroidery.frag
// The picture is rebuilt as short stitch dashes.
// Dash direction follows the luminance gradient, the way satin stitch
// runs across a filled shape. Empty linen keeps a faint horizontal baste.
//
// Technical properties:
// - MAIN only; no custom uniforms beyond existing uTime.
// - One stitch grid, no loop over threads.
// - Fully cyclic when uTime jumps 3600 -> 1.

VARYING vec3 vDirOS;
VARYING vec3 vWorldPos;

const float TAU = 6.28318530718;
const vec3 LUMA_W = vec3(0.299, 0.587, 0.114);

float hash13(vec3 p)
{
    p = fract(p * 0.1031);
    p += dot(p, p.zyx + 31.32);
    return fract((p.x + p.y) * p.z);
}

float noise3(vec3 p)
{
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash13(i);
    float b = hash13(i + vec3(1.0, 0.0, 0.0));
    float c = hash13(i + vec3(0.0, 1.0, 0.0));
    float d = hash13(i + vec3(1.0, 1.0, 0.0));
    float e = hash13(i + vec3(0.0, 0.0, 1.0));
    float f0 = hash13(i + vec3(1.0, 0.0, 1.0));
    float g = hash13(i + vec3(0.0, 1.0, 1.0));
    float h = hash13(i + vec3(1.0, 1.0, 1.0));
    return mix(
        mix(mix(a, b, f.x), mix(c, d, f.x), f.y),
        mix(mix(e, f0, f.x), mix(g, h, f.x), f.y),
        f.z);
}

void tangent(vec3 d, out vec3 tx, out vec3 ty)
{
    vec3 up = abs(d.y) > 0.92 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
    tx = normalize(cross(up, d));
    ty = cross(d, tx);
}

void panel(vec3 d, out vec2 uv, out vec3 axisU, out vec3 axisV, out float panelId)
{
    vec3 a = abs(d);
    if (a.x >= a.y && a.x >= a.z) {
        uv = vec2(d.z, d.y);
        axisU = vec3(0.0, 0.0, 1.0);
        axisV = vec3(0.0, 1.0, 0.0);
        panelId = 0.0;
    } else if (a.y >= a.z) {
        uv = vec2(d.x, d.z);
        axisU = vec3(1.0, 0.0, 0.0);
        axisV = vec3(0.0, 0.0, 1.0);
        panelId = 1.0;
    } else {
        uv = vec2(d.x, d.y);
        axisU = vec3(1.0, 0.0, 0.0);
        axisV = vec3(0.0, 1.0, 0.0);
        panelId = 2.0;
    }
}

float blossom(vec3 d, vec3 c, float rad)
{
    float ang = acos(clamp(dot(normalize(d), normalize(c)), -1.0, 1.0));
    return 1.0 - smoothstep(rad, rad + 0.012, ang);
}

vec3 picture(vec3 d)
{
    vec3 linen = vec3(0.79, 0.73, 0.60);
    vec3 col = linen;
    col = mix(col, vec3(0.74, 0.13, 0.24), blossom(d, vec3(0.25, 0.38, 0.78), 0.22));
    col = mix(col, vec3(0.16, 0.28, 0.62), blossom(d, vec3(-0.48, 0.12, 0.58), 0.18));
    col = mix(col, vec3(0.88, 0.62, 0.16), blossom(d, vec3(0.05, -0.28, 0.82), 0.16));

    float stem = 1.0 - smoothstep(0.025, 0.045, abs(d.x - 0.06 * sin(d.y * 9.0)));
    stem *= smoothstep(0.35, 0.05, d.y) * smoothstep(-0.72, -0.4, d.y);
    col = mix(col, vec3(0.16, 0.38, 0.18), stem);
    return col;
}

void MAIN()
{
    vec3 d = normalize(vDirOS);
    vec3 tx;
    vec3 ty;
    tangent(d, tx, ty);

    vec2 uv;
    vec3 axisU;
    vec3 axisV;
    float panelId;
    panel(d, uv, axisU, axisV, panelId);

    float e = 0.022;
    float lL = dot(picture(normalize(d - tx * e)), LUMA_W);
    float lR = dot(picture(normalize(d + tx * e)), LUMA_W);
    float lD = dot(picture(normalize(d - ty * e)), LUMA_W);
    float lU = dot(picture(normalize(d + ty * e)), LUMA_W);
    vec3 g3 = tx * (lR - lL) + ty * (lU - lD);
    vec2 g2 = vec2(dot(g3, axisU), dot(g3, axisV));
    float glen = length(g2);
    vec2 dir = glen > 0.0015 ? g2 / glen : vec2(1.0, 0.0);

    vec2 f = fract(uv * 26.0) - 0.5;
    float along = dot(f, dir);
    float across = abs(dot(f, vec2(-dir.y, dir.x)));
    float stitch =
        (1.0 - smoothstep(0.045, 0.09, across)) *
        (1.0 - smoothstep(0.26, 0.42, abs(along)));

    vec3 linen = vec3(0.80, 0.74, 0.62);
    vec3 pic = picture(d);
    float motif = smoothstep(0.12, 0.38, length(pic - linen));
    stitch *= mix(0.16, 1.0, motif);

    float fiber = noise3(d * 36.0);
    vec3 thread = mix(vec3(0.52, 0.40, 0.28), pic, motif);
    vec3 col = linen * (0.92 + 0.1 * fiber);
    col *= 1.0 - stitch * 0.28;
    col = mix(col, thread, stitch);

    float seam = smoothstep(0.0, 0.02, fwidth(panelId));
    col = mix(col, col * 0.62, clamp(seam, 0.0, 1.0));

    float heightField = stitch * 0.7 + fiber * 0.05;
    vec3 N = normalize(NORMAL);
    vec3 dx = dFdx(vWorldPos) + N * dFdx(heightField) * 1.2;
    vec3 dy = dFdy(vWorldPos) + N * dFdy(heightField) * 1.2;
    vec3 Nb = normalize(cross(dx, dy));
    if (dot(Nb, N) < 0.0)
        Nb = -Nb;
    NORMAL = normalize(mix(N, Nb, 0.7));

    BASE_COLOR = vec4(clamp(col, 0.0, 1.0), 1.0);
    EMISSIVE_COLOR = clamp(pic * stitch * 0.08, 0.0, 1.0);
    METALNESS = 0.0;
    ROUGHNESS = mix(0.84, 0.62, stitch);
    SPECULAR_AMOUNT = 0.2;
}
