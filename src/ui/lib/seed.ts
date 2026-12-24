export const getSeedForText = (text: string) => {
	let seed = 7;
	for (const letter of text) seed = (Math.imul(seed, 31) + letter.codePointAt(0)!) >>> 0;
	return seed % 100_000;
};
