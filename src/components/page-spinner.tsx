export function PageSpinner() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div
        className="h-10 w-10 animate-spin rounded-full border-4 border-muted border-t-primary"
        role="status"
        aria-label="جارٍ التحميل"
      />
    </div>
  );
}
