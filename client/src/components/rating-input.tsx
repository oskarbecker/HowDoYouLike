import { useState } from "react";
import { Star } from "lucide-react";

interface RatingInputProps {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}

export function RatingInput({ value, onChange, disabled }: RatingInputProps) {
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [hasInteracted, setHasInteracted] = useState(value > 0);
  const currentRating = hoverRating !== null ? hoverRating : (hasInteracted ? value : null);

  const handleStarClick = (rating: number) => {
    if (!disabled) {
      setHasInteracted(true);
      onChange(rating);
    }
  };

  const handleStarHover = (rating: number) => {
    if (!disabled) {
      setHoverRating(rating);
    }
  };

  const handleMouseLeave = () => {
    setHoverRating(null);
  };

  const getStarColor = (starIndex: number) => {
    if (currentRating === null) {
      return "text-slate-300"; // Empty stars when no rating
    } else if (currentRating === 0 && starIndex === 0) {
      return "text-red-500 fill-red-500";
    } else if (currentRating > 0 && starIndex < currentRating) {
      return "text-yellow-500 fill-yellow-500";
    } else {
      return "text-slate-300";
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-700">Rating</span>
        <span className="text-sm text-slate-500">
          {currentRating !== null ? `${currentRating.toFixed(1)}/10` : "Not rated"}
        </span>
      </div>
      
      <div 
        className="flex items-center space-x-1" 
        onMouseLeave={handleMouseLeave}
      >
        {Array.from({ length: 11 }, (_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => handleStarClick(i)}
            onMouseEnter={() => handleStarHover(i)}
            disabled={disabled}
            className={`transition-colors ${disabled ? 'cursor-not-allowed' : 'cursor-pointer hover:scale-110'}`}
          >
            <Star 
              className={`h-5 w-5 ${getStarColor(i)}`}
            />
          </button>
        ))}
      </div>
      

    </div>
  );
}
