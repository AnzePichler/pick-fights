// components/picks/SubmitPicksButton.tsx
type Props = {
  pickedCount: number;
  totalFights: number;
  disabled: boolean;
  isSubmitting: boolean;
  isLocked?: boolean;
  onSubmit: () => void;
};

export default function SubmitPicksButton({
  pickedCount,
  totalFights,
  disabled,
  isSubmitting,
  isLocked = false,
  onSubmit,
}: Props) {
  const label = isSubmitting
    ? "Submitting..."
    : isLocked
      ? "Picks locked"
      : "Submit picks";

  return (
    <div data-picks-submit className="fixed inset-x-0 bottom-0 z-50 border-t border-neutral-200 bg-white px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
        <p role="status" className="text-sm font-semibold text-neutral-700">
          {pickedCount} of {totalFights} picked
        </p>
        <button
          type="button"
          disabled={disabled}
          aria-busy={isSubmitting}
          onClick={onSubmit}
          className="pf-action inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-blue-500 px-6 py-3 font-bold text-white enabled:cursor-pointer enabled:hover:bg-blue-600 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-500"
        >
          {isSubmitting && <span aria-hidden="true" className="pf-spinner" />}
          {label}
        </button>
      </div>
    </div>
  );
}
