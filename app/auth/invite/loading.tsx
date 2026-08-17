export default function Loading() {
  return (
    <div className="flex items-center justify-center h-screen bg-muted">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent mx-auto mb-4"></div>
        <p className="text-foreground">Processing your invitation...</p>
      </div>
    </div>
  );
}
