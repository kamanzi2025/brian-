/** Search box for the top of a list page: live filter, with a clear (x) button. */
export function ListSearch({ value, onChange, placeholder = 'Search…' }) {
  return (
    <div className="relative">
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="glass-input pl-4 pr-10 py-3 text-sm"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full text-gray-500 hover:text-blue-800 hover:bg-blue-100/60 flex items-center justify-center text-lg leading-none"
        >
          ×
        </button>
      )}
    </div>
  )
}
