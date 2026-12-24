import commonSource from "#/render/shaders/common.glsl?raw";
import fibreSource from "#/render/shaders/fibre.frag?raw";
import loadSource from "#/render/shaders/load.frag?raw";
import paintSource from "#/render/shaders/paint.frag?raw";
import presentSource from "#/render/shaders/present.frag?raw";
import spreadSource from "#/render/shaders/spread.frag?raw";
import type { Layer, Sheet } from "#/render/sheet.ts";

const SPREAD_STEPS = 34;
const SPREAD_REACH = 1.1;

const VERTEX_SOURCE = `#version 300 es
void main() {
	vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
	gl_Position = vec4(corner * 2. - 1., 0., 1.);
}`;

type Uniform = number | number[] | WebGLTexture;

const compileShader = (gl: WebGL2RenderingContext, type: number, source: string) => {
	const shader = gl.createShader(type)!;
	gl.shaderSource(shader, source);
	gl.compileShader(shader);
	if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
		throw new Error(`A shader failed to compile: ${gl.getShaderInfoLog(shader)}`);
	}
	return shader;
};

const createProgram = (gl: WebGL2RenderingContext, source: string) => {
	const program = gl.createProgram();
	gl.attachShader(program, compileShader(gl, gl.VERTEX_SHADER, VERTEX_SOURCE));
	gl.attachShader(program, compileShader(gl, gl.FRAGMENT_SHADER, `${commonSource}\n${source}`));
	gl.linkProgram(program);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
		throw new Error(`A shader failed to link: ${gl.getProgramInfoLog(program)}`);
	}
	return program;
};

type PresentOptions = {
	time: number;
	reveal: number;
	banner: [x: number, y: number, width: number, height: number];
};

export const createPainter = (canvas: HTMLCanvasElement, sheet: Sheet, { preserveDrawingBuffer = false } = {}) => {
	const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, preserveDrawingBuffer });
	if (!gl) throw new Error("This browser doesn't support WebGL2");
	if (!gl.getExtension("EXT_color_buffer_float")) throw new Error("This graphics card can't draw to float textures");

	const width = sheet.wash.canvas.width;
	const height = sheet.wash.canvas.height;
	canvas.width = width;
	canvas.height = height;

	const framebuffer = gl.createFramebuffer();
	gl.bindVertexArray(gl.createVertexArray());

	const createTexture = () => {
		const texture = gl.createTexture();
		gl.bindTexture(gl.TEXTURE_2D, texture);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		return texture;
	};
	const createTarget = (format: number) => {
		const texture = createTexture();
		gl.texStorage2D(gl.TEXTURE_2D, 1, format, width, height);
		return texture;
	};
	const uploadLayer = (layer: Layer) => {
		const texture = createTexture();
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, layer.canvas);
		return texture;
	};

	const drawPass = (program: WebGLProgram, target: WebGLTexture | null, uniforms: Record<string, Uniform>) => {
		gl.bindFramebuffer(gl.FRAMEBUFFER, target && framebuffer);
		if (target) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target, 0);
		gl.viewport(0, 0, width, height);
		gl.useProgram(program);
		gl.uniform2f(gl.getUniformLocation(program, "uSize"), width, height);

		let unit = 0;
		for (const [name, value] of Object.entries(uniforms)) {
			const location = gl.getUniformLocation(program, name);
			if (typeof value === "number") {
				gl.uniform1f(location, value);
			} else if (Array.isArray(value)) {
				gl.uniform4fv(location, value);
			} else {
				gl.activeTexture(gl.TEXTURE0 + unit);
				gl.bindTexture(gl.TEXTURE_2D, value);
				gl.uniform1i(location, unit++);
			}
		}
		gl.drawArrays(gl.TRIANGLES, 0, 3);
	};

	const loadProgram = createProgram(gl, loadSource);
	const spreadProgram = createProgram(gl, spreadSource);
	const paintProgram = createProgram(gl, paintSource);
	const presentProgram = createProgram(gl, presentSource);

	const uWetness = uploadLayer(sheet.wetness);
	const uInk = uploadLayer(sheet.ink);
	const uMist = uploadLayer(sheet.mist);
	const washTexture = uploadLayer(sheet.wash);
	let current = createTarget(gl.RGBA16F);
	let next = createTarget(gl.RGBA16F);

	const blankDensity = createTarget(gl.RGBA16F);
	gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
	gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, blankDensity, 0);
	gl.clearColor(0, 0, 0, 1);
	gl.clear(gl.COLOR_BUFFER_BIT);

	const uFibre = createTarget(gl.RGBA16F);
	drawPass(createProgram(gl, fibreSource), uFibre, {});

	drawPass(loadProgram, current, { uWash: washTexture });
	for (let step = 0; step < SPREAD_STEPS; step++) {
		drawPass(spreadProgram, next, { uDensity: current, uWetness, uFibre, uReach: SPREAD_REACH });
		[current, next] = [next, current];
	}

	const paintState = (uDensity: WebGLTexture, uInkAmount: number) => {
		const target = createTarget(gl.RGBA8);
		drawPass(paintProgram, target, { uDensity, uWetness, uInk, uMist, uInkAmount });
		return target;
	};
	const uBlank = paintState(blankDensity, 0);
	const uWashes = paintState(current, 0);
	const uFinished = paintState(current, 1);

	for (const texture of [current, next, blankDensity, uFibre, washTexture, uWetness, uInk]) gl.deleteTexture(texture);

	return {
		present: ({ time, reveal, banner }: PresentOptions) =>
			drawPass(presentProgram, null, {
				uBlank,
				uWashes,
				uFinished,
				uMist,
				uTime: time,
				uReveal: reveal,
				uBanner: banner,
			}),
	};
};
