export default function PageWrapper({ children, className = '' }) {
  return (
    <main className={`max-w-[1100px] mx-auto px-6 py-8 ${className}`}>
      {children}
    </main>
  );
}
