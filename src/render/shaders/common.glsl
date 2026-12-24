#version 300 es
precision highp float;
precision highp sampler2D;

uniform vec2 uSize;

const vec2 SHEET = vec2(1600., 900.);
const vec3 PAPER = vec3(.938, .912, .858);

float hash21(vec2 p) {
	uvec2 q = uvec2(ivec2(p)) * uvec2(1597334673u, 3812015801u);
	uint n = (q.x ^ q.y) * 1597334673u;
	n ^= n >> 15;
	return float(n * 2246822519u) / 4294967295.;
}

float valueNoise(vec2 p) {
	vec2 cell = floor(p), f = p - cell;
	f = f * f * (3. - 2. * f);
	return mix(
		mix(hash21(cell), hash21(cell + vec2(1, 0)), f.x),
		mix(hash21(cell + vec2(0, 1)), hash21(cell + vec2(1, 1)), f.x), f.y);
}

float cloudNoise(vec2 p) {
	float sum = 0., weight = .5;
	for (int i = 0; i < 5; i++) {
		sum += weight * valueNoise(p);
		p = mat2(1.62, 1.18, -1.18, 1.62) * p + 17.3;
		weight *= .5;
	}
	return sum / .96875;
}

float getFibreAngle(vec2 p) {
	return cloudNoise(p * .011 + 40.) * 12.;
}

vec2 toSheet(vec2 fragment) {
	return vec2(fragment.x, uSize.y - fragment.y) / uSize * SHEET;
}
