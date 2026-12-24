// Calls back when the element's size in screen pixels changes, browser zoom included. Safari only reports layout size.
export const observePixels = (element: Element, onChange: () => void) => {
	const observer = new ResizeObserver(onChange);
	try {
		observer.observe(element, { box: "device-pixel-content-box" });
	} catch {
		observer.observe(element);
	}
	return () => observer.disconnect();
};
