import React, { useState } from 'react';

interface CourseRatingModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (rating: number, feedback: string) => void;
  courseName: string;
}

const Star = ({ filled, onClick, onMouseEnter, onMouseLeave }: { filled: boolean; onClick: () => void; onMouseEnter: () => void; onMouseLeave: () => void; }) => (
  <svg
    onClick={onClick}
    onMouseEnter={onMouseEnter}
    onMouseLeave={onMouseLeave}
    className={`h-10 w-10 cursor-pointer transition-transform duration-150 ${filled ? 'text-yellow-400 scale-110 drop-shadow-[0_0_8px_#FFD700]' : 'text-gray-500 hover:text-yellow-300'}`}
    fill={filled ? '#FFD700' : 'none'}
    stroke="#FFD700"
    strokeWidth="2"
    viewBox="0 0 24 24"
  >
    <polygon points="12,2 15,9 22,9.5 17,14.5 18.5,22 12,18 5.5,22 7,14.5 2,9.5 9,9" />
  </svg>
);

const CourseRatingModal: React.FC<CourseRatingModalProps> = ({ open, onClose, onSubmit, courseName }) => {
  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!open) return null;

  if (submitted) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm" onClick={onClose}>
        <div className="bg-[#181f2a] border border-green-400 rounded-xl p-8 w-full max-w-md mx-auto text-center shadow-xl" onClick={e => e.stopPropagation()}>
          <div className="text-4xl mb-4">🎉</div>
          <div className="text-2xl font-bold text-green-400 mb-2">Thank you for your feedback!</div>
          <div className="text-white font-mono mb-4">Your rating helps us improve future courses.</div>
          <button className="mt-4 px-6 py-2 rounded bg-[#39ff14] text-black font-bold font-mono hover:bg-[#00ff99] transition" onClick={onClose}>Close</button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-[#181f2a] border border-green-400 rounded-xl p-8 w-full max-w-md mx-auto text-center shadow-xl" onClick={e => e.stopPropagation()}>
        <div className="text-3xl mb-2 text-[#80FF00] font-bold">Congratulations!</div>
        <div className="text-lg text-white mb-4 font-mono">You completed "{courseName}"</div>
        <div className="text-md text-blue-200 mb-2">How would you rate this course?</div>
        <div className="flex justify-center gap-2 mb-4">
          {[1,2,3,4,5].map(star => (
            <Star
              key={star}
              filled={hovered ? star <= hovered : star <= rating}
              onClick={() => setRating(star)}
              onMouseEnter={() => setHovered(star)}
              onMouseLeave={() => setHovered(0)}
            />
          ))}
        </div>
        <textarea
          className="w-full p-3 rounded bg-black border border-green-400 text-white font-mono mb-4 resize-none focus:border-[#39ff14] focus:outline-none"
          rows={3}
          placeholder="What did you like or dislike? (optional)"
          value={feedback}
          onChange={e => setFeedback(e.target.value)}
        />
        <button
          className={`w-full py-3 rounded font-bold font-mono text-lg transition-all ${rating ? 'bg-[#39ff14] text-black hover:bg-[#00ff99]' : 'bg-gray-700 text-gray-400 cursor-not-allowed'}`}
          disabled={!rating}
          onClick={() => { onSubmit(rating, feedback); setSubmitted(true); }}
        >
          Submit
        </button>
        <button
          className="mt-3 text-sm text-gray-400 underline hover:text-white"
          onClick={onClose}
        >
          Maybe later
        </button>
      </div>
    </div>
  );
};

export default CourseRatingModal; 