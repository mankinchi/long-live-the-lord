uniform sampler2D uDensity;
uniform sampler2D uWetness;
uniform sampler2D uInk;
uniform sampler2D uMist;
uniform float uInkAmount;
out vec4 colour;

vec3 readInk(vec2 uv) {
	return -log(max(texture(uInk, uv).rgb, vec3(.03)));
}

void main() {
	vec2 uv = gl_FragCoord.xy / uSize;
	vec2 p = toSheet(gl_FragCoord.xy);
	vec2 wobble = (vec2(cloudNoise(p * .045), cloudNoise(p * .045 + 90.)) - .5) * 5. / SHEET;
	vec2 at = uv + wobble;

	vec3 wash = texture(uDensity, at).rgb;
	vec3 around = vec3(0.);
	vec3 bleed = vec3(0.), feather = vec3(0.);
	for (int i = 0; i < 12; i++) {
		float turn = float(i) * 2.399963, radius = sqrt((float(i) + .5) / 12.);
		vec2 dir = vec2(cos(turn), sin(turn)) * radius / SHEET;
		around += texture(uDensity, at + dir * 9.).rgb;
		bleed += readInk(uv + dir * 5.);
		feather += readInk(uv + wobble * .3 + dir * 1.1);
	}
	around /= 12.;
	bleed /= 12.;
	feather /= 12.;

	// pigment pools just inside the drying edge
	vec3 pooled = wash * (1. + 1.5 * clamp((wash - around) / (wash + .12), 0., .6));
	float grain = valueNoise(p * 1.1) * .6 + valueNoise(p * 2.3) * .4;
	float turbulence = cloudNoise(p * .013 + 7.);
	pooled *= (.8 + .4 * grain) * (.68 + .64 * turbulence);

	vec3 line = mix(readInk(uv + wobble * .3), feather, .5) * (.9 + .2 * grain);
	// dry ink skips the hollows of the paper
	float hollow = valueNoise(p * .62 + 11.) * .5 + valueNoise(p * 1.35) * .5;
	float load = max(line.r, max(line.g, line.b));
	line *= smoothstep(hollow - .3, hollow + .1, load * .95 + .14);

	vec3 total = pooled + (line + bleed * .1) * uInkAmount;

	float mist = texture(uMist, uv).r * smoothstep(.2, .75, cloudNoise(p * vec2(.006, .014) + 3.) + .12);
	total *= 1. - .75 * mist;

	float angle = getFibreAngle(p);
	vec2 q = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * p;
	float fibre = pow(1. - abs(2. * valueNoise(q * vec2(.045, 1.3)) - 1.), 16.);
	float cloudy = cloudNoise(p * .004 + 21.);
	vec2 edge = abs(uv - .5) * 2.;
	float age = smoothstep(.55, 1.25, length(edge)) * .6 + cloudy * .35;
	vec3 paper = PAPER * mix(vec3(1.), vec3(.972, .945, .885), age) * (1. + .014 * (grain - .5)) + fibre * .014;

	total *= 1. + fibre * .22;
	colour = vec4(paper * exp(-total), 1.);
}
