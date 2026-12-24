export type SaveStorage = Pick<Storage, "getItem" | "setItem">;
export type KeptSave = { keptAt: number; code: string };

const MOST_KEPT = 5;

// used when the browser blocks storage, and lost when the page closes
export const createMemoryStorage = (): SaveStorage => {
	const items = new Map<string, string>();
	return {
		getItem: (key) => items.get(key) ?? null,
		setItem: (key, value) => {
			items.set(key, value);
		},
	};
};

export const encodeCode = (text: string) => btoa(encodeURIComponent(text));

export const decodeCode = (code: string) => {
	try {
		return decodeURIComponent(atob(code.trim()));
	} catch {
		throw new Error("This code is incomplete. Copy all of it and try again.");
	}
};

// newest first
export const listKeptSaves = (storage: SaveStorage, key: string): KeptSave[] => {
	try {
		const saves: unknown = JSON.parse(storage.getItem(key) ?? "[]");
		return Array.isArray(saves) ? saves : [];
	} catch {
		return [];
	}
};

export const keepSave = (storage: SaveStorage, key: string, save: KeptSave) =>
	storage.setItem(key, JSON.stringify([save, ...listKeptSaves(storage, key)].slice(0, MOST_KEPT)));
