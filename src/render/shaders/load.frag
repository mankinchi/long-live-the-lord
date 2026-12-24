// Stores optical density: -log(colour)
uniform sampler2D uWash;
out vec4 density;

void main() {
	vec2 uv = gl_FragCoord.xy / uSize;
	density = vec4(-log(max(texture(uWash, uv).rgb, vec3(.012))), 1.);
}
