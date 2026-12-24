uniform sampler2D uBlank;
uniform sampler2D uWashes;
uniform sampler2D uFinished;
uniform sampler2D uMist;
uniform float uTime;
uniform float uReveal;
uniform vec4 uBanner;
out vec4 colour;

void main() {
	vec2 uv = gl_FragCoord.xy / uSize;
	vec2 p = toSheet(gl_FragCoord.xy);

	vec2 fromPole = (p - uBanner.xy) / uBanner.zw;
	float cloth = smoothstep(.08, .28, fromPole.x) * (1. - smoothstep(1.1, 1.4, fromPole.x))
		* smoothstep(0., .5, fromPole.y) * (1. - smoothstep(1.02, 1.25, fromPole.y));
	float sway = sin(uTime * 1.3 - fromPole.y * 4.) * .7 + sin(uTime * .61) * .6;
	vec2 at = uv + vec2(sway * cloth * fromPole.y * 4., 0.) / SHEET;

	vec3 paint = texture(uFinished, at).rgb;
	float drawn = 1.;
	if (uReveal < 1.) {
		float arrival = cloudNoise(p * .0042 + 60.) * .75 + distance(p, vec2(1100., 420.)) / 1900.;
		float progress = uReveal * 2.4;
		float damp = smoothstep(arrival, arrival + .32, progress);
		drawn = smoothstep(arrival + .3, arrival + .62, progress);
		paint = mix(mix(texture(uBlank, uv).rgb, texture(uWashes, at).rgb, damp), paint, drawn);
	}

	float drift = cloudNoise(vec2(p.x * .0032 - uTime * .011, p.y * .009 + uTime * .002));
	float veil = texture(uMist, uv).r * smoothstep(.42, .78, drift) * drawn;
	colour = vec4(mix(paint, texture(uBlank, uv).rgb, veil * .62), 1.);
}
