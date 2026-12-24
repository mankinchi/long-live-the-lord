// One channel per axis: how easily water moves along 0, 45, 90 and 135 degrees.
out vec4 permeability;

void main() {
	vec2 p = toSheet(gl_FragCoord.xy);
	vec4 ease;
	float angle = getFibreAngle(p);
	for (int i = 0; i < 4; i++) {
		float turn = float(i) * .7853982;
		float along = cos(turn - angle);
		ease[i] = mix(.22, 1., along * along) * (.55 + .9 * valueNoise(p * .9 + float(i) * 13.));
	}
	permeability = ease;
}
