export function WaveformIndicator({ active = false }) {
  return (
    <div className="inline-flex items-center gap-1 h-5" aria-hidden="true">
      <span
        className={`w-1 rounded-full bg-[#4F46E5] transition-all ${
          active ? 'h-4 animate-wave-1' : 'h-1.5 opacity-40'
        }`}
      />
      <span
        className={`w-1 rounded-full bg-[#4F46E5] transition-all ${
          active ? 'h-5 animate-wave-2' : 'h-1.5 opacity-40'
        }`}
      />
      <span
        className={`w-1 rounded-full bg-[#7C3AED] transition-all ${
          active ? 'h-4 animate-wave-3' : 'h-1.5 opacity-40'
        }`}
      />
      <span
        className={`w-1 rounded-full bg-[#4F46E5] transition-all ${
          active ? 'h-5 animate-wave-4' : 'h-1.5 opacity-40'
        }`}
      />
      <span
        className={`w-1 rounded-full bg-[#4F46E5] transition-all ${
          active ? 'h-3.5 animate-wave-5' : 'h-1.5 opacity-40'
        }`}
      />
    </div>
  )
}
