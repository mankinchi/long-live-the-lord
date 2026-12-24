import { useEffect, useState } from "react";

const LOCK_NAME = "long-live-the-lord";

type TabState = "waiting" | "owner" | "duplicate";

// two open tabs would overwrite each other's save
export const useSingleTab = () => {
	const [state, setState] = useState<TabState>(navigator.locks ? "waiting" : "owner");

	useEffect(() => {
		if (!navigator.locks) return;

		const stopper = new AbortController();
		let release = () => {};
		const hold = () => {
			setState("owner");
			return new Promise<void>((resolve) => {
				release = resolve;
			});
		};

		navigator.locks
			.request(LOCK_NAME, { ifAvailable: true }, async (lock) => {
				if (stopper.signal.aborted) return;
				if (lock) {
					await hold();
					return;
				}
				setState("duplicate");
				navigator.locks.request(LOCK_NAME, { signal: stopper.signal }, hold).catch(() => {});
			})
			// locks are refused when the browser blocks site data
			.catch(() => setState("owner"));

		return () => {
			stopper.abort();
			release();
		};
	}, []);

	return state;
};
