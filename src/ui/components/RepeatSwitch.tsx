import { InkButton } from "#/ui/components/InkButton.tsx";

export const RepeatSwitch = ({ isOn, onFlip }: { isOn: boolean; onFlip: () => void }) => (
	<div className="absolute right-4 bottom-4">
		<InkButton isSelected={isOn} onClick={onFlip}>
			{isOn ? "Repeat: on" : "Repeat: off"}
		</InkButton>
	</div>
);
