export default function Loading() {
  return (
    <div role="status" aria-busy="true" aria-label="Loading" className="space-y-6">
      <div className="h-10 w-64 animate-pulse rounded-sm bg-paper-2 motion-reduce:animate-none" />
      <div className="h-4 w-96 max-w-full animate-pulse rounded-sm bg-paper-2 motion-reduce:animate-none" />
      <div className="h-40 animate-pulse rounded-sm bg-paper-2 motion-reduce:animate-none" />
    </div>
  );
}
