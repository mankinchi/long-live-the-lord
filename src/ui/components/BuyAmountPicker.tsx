import type { BuyAmount } from "#/engine/view.ts";
import { InkButton } from "#/ui/components/InkButton.tsx";
import { useGame, useGameStore } from "#/ui/GameProvider.tsx";

const AMOUNTS: BuyAmount[] = [1, 5, 10, "max"];

export const BuyAmountPicker = () => {
	const store = useGameStore();
	const { buyAmount } = useGame();

	return (
		<div className="flex items-baseline gap-1 px-2">
			<span className="mr-1 text-base text-faded">Buy</span>
			{AMOUNTS.map((amount) => (
				<InkButton key={amount} isSelected={amount === buyAmount} onClick={() => store.setBuyAmount(amount)}>
					{amount === "max" ? "max" : `×${amount}`}
				</InkButton>
			))}
		</div>
	);
};
