import React, { useState } from 'react';
import { CheckCircle, MessageSquare, Star } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { studentService } from '../services/student.service';

const categories = ['Suggestion', 'Bug Report', 'General Feedback'];

export const FeedbackPage = ({ submitFeedback = studentService.submitFeedback }) => {
  const { notify } = useToast();
  const [rating, setRating] = useState(0);
  const [category, setCategory] = useState(categories[2]);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setSuccessMessage('');
    try {
      const result = await submitFeedback({ rating, category, message });
      setSuccessMessage(result.message);
      setRating(0);
      setCategory(categories[2]);
      setMessage('');
      notify(result.message, 'success');
    } catch (error) {
      notify(error.response?.data?.detail || 'Could not submit your feedback. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="p-6 rounded-2xl glass-panel border-l-4 border-l-cyan-500">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-cyan-500/15 border border-cyan-400/55 text-cyan-700 dark:text-cyan-300 flex items-center justify-center">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-cyan-800 dark:text-cyan-300">
              Help us improve
            </span>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Share your feedback</h1>
          </div>
        </div>
        <p className="text-sm text-slate-600 dark:text-sky-100/70 mt-3">
          Tell us what is working well or how we can make SkillBridge better.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="p-6 sm:p-8 rounded-2xl glass-panel space-y-6">
        {successMessage && (
          <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-300/70 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-800 dark:text-emerald-300">
            <CheckCircle className="w-5 h-5 shrink-0" />
            {successMessage}
          </div>
        )}

        <fieldset>
          <legend className="text-sm font-semibold text-slate-800 dark:text-sky-50">Your rating</legend>
          <div className="flex items-center gap-1 mt-2" role="radiogroup" aria-label="Rating">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={rating === value}
                aria-label={`${value} star${value === 1 ? '' : 's'}`}
                onClick={() => setRating(value)}
                className="rounded-lg p-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-500"
              >
                <Star className={`w-8 h-8 transition-colors ${value <= rating ? 'fill-amber-400 text-amber-500' : 'text-slate-300 dark:text-slate-600'}`} />
              </button>
            ))}
            <span className="ml-2 text-xs text-slate-500 dark:text-sky-100/60">
              {rating ? `${rating} out of 5` : 'Choose 1 to 5 stars'}
            </span>
          </div>
        </fieldset>

        <div className="space-y-2">
          <label htmlFor="feedback-category" className="text-sm font-semibold text-slate-800 dark:text-sky-50">
            Feedback category
          </label>
          <select
            id="feedback-category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="w-full rounded-xl border border-sky-200/80 dark:border-cyan-500/25 bg-white/70 dark:bg-[#07132f]/70 px-4 py-3 text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
          >
            {categories.map((option) => <option key={option}>{option}</option>)}
          </select>
        </div>

        <div className="space-y-2">
          <label htmlFor="feedback-message" className="text-sm font-semibold text-slate-800 dark:text-sky-50">
            Message
          </label>
          <textarea
            id="feedback-message"
            required
            minLength={1}
            maxLength={2000}
            rows={6}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Share your thoughts with us..."
            className="w-full resize-y rounded-xl border border-sky-200/80 dark:border-cyan-500/25 bg-white/70 dark:bg-[#07132f]/70 px-4 py-3 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500"
          />
          <p className="text-right text-xs text-slate-500 dark:text-sky-100/60">{message.length}/2000</p>
        </div>

        <button
          type="submit"
          disabled={submitting || !rating || !message.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-xl btn-gradient px-5 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? 'Submitting...' : 'Submit Feedback'}
        </button>
      </form>
    </div>
  );
};
