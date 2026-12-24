export type Random = () => number;

export const createRandom = (seed: number): Random => {
	let state = seed >>> 0;

	return () => {
		state = (state + 0x9e3779b9) >>> 0;
		let mixed = state;
		mixed = Math.imul(mixed ^ (mixed >>> 16), 0x21f0aaad);
		mixed = Math.imul(mixed ^ (mixed >>> 15), 0x735a2d97);
		return ((mixed ^ (mixed >>> 15)) >>> 0) / 2 ** 32;
	};
};

const getLatticeValue = (seed: number, index: number) => createRandom(Math.imul(seed + 1, 7919) + index)();

export const getNoise = (seed: number, position: number) => {
	const index = Math.floor(position);
	const fraction = position - index;
	const eased = fraction * fraction * (3 - 2 * fraction);
	const start = getLatticeValue(seed, index);

	return start + (getLatticeValue(seed, index + 1) - start) * eased;
};

export const getLayeredNoise = (seed: number, position: number) =>
	getNoise(seed, position) * 0.55 + getNoise(seed + 11, position * 2.3) * 0.3 + getNoise(seed + 23, position * 5.1) * 0.15;
