import { Slider } from "@/components/ui/slider";

interface RatingInputProps {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}

export function RatingInput({ value, onChange, disabled }: RatingInputProps) {
  const handleChange = (values: number[]) => {
    onChange(values[0]);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center space-x-2">
        <Slider
          value={[value]}
          onValueChange={handleChange}
          max={10}
          min={0}
          step={0.1}
          className="flex-1"
          disabled={disabled}
        />
        <span className="text-lg font-semibold text-primary w-12 text-center">
          {value.toFixed(1)}
        </span>
      </div>
      <div className="flex justify-between text-xs text-slate-500">
        <span>0</span>
        <span>5</span>
        <span>10</span>
      </div>
    </div>
  );
}
