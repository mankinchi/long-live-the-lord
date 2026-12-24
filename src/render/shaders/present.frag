uniform sampler2D uBlank;
uniform sampler2D uWashes;
uniform sampler2D uFinished;
uniform sampler2D uMist;
uniform float uTime;
uniform float uReveal;
uniform sampler2D uLife;
// xy: where the ink starts to spread, z: 1 over another painting, w: opacity of the figures
uniform vec4 uSource;
uniform vec4 uBanner;
uniform vec4 uCamera;
out vec4 colour;

void main() {
	vec2 screen = gl_FragCoord.xy / uSize;
	vec2 fromTop = uCamera.xy + vec2(screen.x, 1. - screen.y) * uCamera.z;
	vec2 uv = vec2(fromTop.x, 1. - fromTop.y);
	vec2 p = fromTop * SHEET;

	vec2 fromPole = (p - uBanner.xy) / uBanner.zw;
	float cloth = smoothstep(.08, .28, fromPole.x) * (1. - smoothstep(1.1, 1.4, fromPole.x))
		* smoothstep(0., .5, fromPole.y) * (1. - smoothstep(1.02, 1.25, fromPole.y));
	float sway = sin(uTime * 1.3 - fromPole.y * 4.) * .7 + sin(uTime * .61) * .6;
	vec2 at = uv + vec2(sway * cloth * fromPole.y * 4., 0.) / SHEET;

	vec3 paint = texture(uFinished, at).rgb;
	float drawn = 1., damp = 1.;
	if (uReveal < 1.) {
		float arrival = cloudNoise(p * .0042 + 60.) * .75 + distance(p, uSource.xy) / 1900.;
		float progress = uReveal * 2.4;
		damp = smoothstep(arrival, arrival + .32, progress);
		drawn = smoothstep(arrival + .3, arrival + .62, progress);
		paint = mix(mix(texture(uBlank, uv).rgb, texture(uWashes, at).rgb, damp), paint, drawn);
	}

	vec4 life = texture(uLife, screen) * drawn * uSource.w;
	paint = paint * (1. - life.a) + texture(uBlank, uv).rgb * life.rgb;

	float drift = cloudNoise(vec2(p.x * .0032 - uTime * .011, p.y * .009 + uTime * .002));
	float veil = texture(uMist, uv).r * smoothstep(.42, .78, drift) * drawn;
	colour = vec4(mix(paint, texture(uBlank, uv).rgb, veil * .62), mix(1., damp, uSource.z));
}
