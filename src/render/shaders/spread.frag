uniform sampler2D uDensity;
uniform sampler2D uWetness;
uniform sampler2D uFibre;
uniform float uReach;
out vec4 density;

const vec2 AXES[4] = vec2[4](vec2(1, 0), vec2(.7071, .7071), vec2(0, 1), vec2(-.7071, .7071));

void main() {
	vec2 uv = gl_FragCoord.xy / uSize;
	vec4 here = texture(uDensity, uv);
	float wetHere = texture(uWetness, uv).r;
	vec4 permeability = texture(uFibre, uv);
	vec4 flow = vec4(0.);

	for (int i = 0; i < 4; i++) {
		vec2 reach = AXES[i] * uReach / SHEET;
		float wetAhead = min(wetHere, texture(uWetness, uv + reach).r) + .04;
		float wetBehind = min(wetHere, texture(uWetness, uv - reach).r) + .04;
		flow += permeability[i] * ((texture(uDensity, uv + reach) - here) * wetAhead + (texture(uDensity, uv - reach) - here) * wetBehind);
	}
	density = here + flow * .115;
}
