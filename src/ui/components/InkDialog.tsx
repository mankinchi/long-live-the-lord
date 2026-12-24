import { type ReactNode, useLayoutEffect, useRef } from "react";
import { InkCanvas } from "#/ui/components/InkCanvas.tsx";
import { createCardDrawing } from "#/ui/ink/draw.ts";

type InkDialogProps = {
	title: string;
	children: ReactNode;
	// left out when the player has to answer
	onClose?: () => void;
};

const drawFrame = createCardDrawing(4021, "plain");

const openDialog = (dialog: HTMLDialogElement) => {
	dialog.showModal();
	// keeps a stray Enter from picking the first choice
	dialog.focus();
};

export const InkDialog = ({ title, children, onClose }: InkDialogProps) => {
	const ref = useRef<HTMLDialogElement>(null);

	useLayoutEffect(() => {
		const dialog = ref.current!;
		openDialog(dialog);
		return () => dialog.close();
	}, []);

	return (
		<dialog
			ref={ref}
			tabIndex={-1}
			onCancel={(event) => {
				event.preventDefault();
				onClose?.();
			}}
			// Chrome closes the dialog on a second Escape, even when the first was prevented
			onClose={() => {
				if (!onClose && ref.current?.isConnected) openDialog(ref.current);
			}}
			className="fixed inset-0 m-auto h-fit w-2xl animate-soak max-h-none overflow-visible bg-paper text-ink outline-none"
		>
			<InkCanvas draw={drawFrame} />
			<div className="relative flex max-h-[92dvh] flex-col gap-5 overflow-y-auto px-12 py-10">
				<h2 className="font-brush text-4xl leading-tight">{title}</h2>
				{children}
			</div>
		</dialog>
	);
};
