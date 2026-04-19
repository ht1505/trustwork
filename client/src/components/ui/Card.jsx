export default function Card({ children, className = '', padding = 'p-6', hover = false }) {
  return (
    <div
      className={`
        bg-card rounded-xl
        border border-white/[0.06]
        ${padding}
        ${hover ? 'hover:border-indigo/30 hover:shadow-lg hover:shadow-indigo/5 transition-all duration-300' : ''}
        ${className}
      `}
    >
      {children}
    </div>
  );
}
