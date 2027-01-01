import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

export default function TextField({
  label,
  id,
  name,
  type = 'text',
  ...props
}) {
  const [showPassword, setShowPassword] = useState(false)
  const isPassword = type === 'password'
  const inputId = id || name

  return (
    <div className="block">
      <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <div className={isPassword ? 'relative' : undefined}>
        <input
          {...props}
          id={inputId}
          name={name}
          type={isPassword && showPassword ? 'text' : type}
          className={`w-full rounded-xl border border-[#e6e1d6] bg-white px-3 py-2.5 outline-none ring-[#245C45] focus:ring-2 dark:border-[#2c3531] dark:bg-[#121614]${isPassword ? ' pr-11' : ''}`}
        />
        {isPassword ? (
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখান'}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-0 flex items-center px-3 text-[#5f675f] hover:text-[#245C45] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#245C45] dark:text-[#c9c2b4] dark:hover:text-[#8dceb4]"
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        ) : null}
      </div>
    </div>
  )
}
