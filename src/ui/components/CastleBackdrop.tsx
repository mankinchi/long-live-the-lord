import { useEffect, useRef } from "react";
import type { ActivityView, PlaceId } from "#/engine/view.ts";
import { type Castle, startCastle } from "#/scene/start-castle.ts";

type CastleBackdropProps = { place?: PlaceId; activity?: ActivityView };

export const CastleBackdrop = ({ place, activity }: CastleBackdropProps) => {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const castleRef = useRef<Castle>(undefined);

	useEffect(() => {
		try {
			const castle = startCastle(canvasRef.current!);
			castleRef.current = castle;
			return castle.stop;
		} catch (error) {
			// the game stays playable on bare paper
			console.error(error);
			return undefined;
		}
	}, []);

	useEffect(() => castleRef.current?.focusOn(place), [place]);
	useEffect(() => castleRef.current?.setActivity(activity));

	return <canvas ref={canvasRef} className="absolute top-1/2 right-0 aspect-video w-[max(100%,100dvh*16/9)] max-w-none -translate-y-1/2" />;
};
