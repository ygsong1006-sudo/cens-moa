export function ErrorBanner({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <div className="bg-brand-red/5 border border-brand-red/20 text-brand-red text-sm rounded-xl px-4 py-3">
      {message}
    </div>
  );
}
