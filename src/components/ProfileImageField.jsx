import { useState } from 'react'

const MAX_FILE_SIZE = 5 * 1024 * 1024
const MAX_DIMENSION = 512

export default function ProfileImageField({ value, onChange }) {
  const [error, setError] = useState('')

  function selectImage(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setError('')

    if (!file.type.startsWith('image/')) {
      setError('ছবির ফাইল নির্বাচন করুন।')
      return
    }
    if (file.size > MAX_FILE_SIZE) {
      setError('ছবির ফাইল ৫ এমবির মধ্যে হতে হবে।')
      return
    }

    const reader = new FileReader()
    reader.onerror = () =>
      setError('ছবিটি পড়া যায়নি। অন্য ছবি নির্বাচন করুন।')
    reader.onload = () => {
      const image = new Image()
      image.onerror = () =>
        setError('ছবিটি খোলা যায়নি। অন্য ছবি নির্বাচন করুন।')
      image.onload = () => {
        const scale = Math.min(
          1,
          MAX_DIMENSION / Math.max(image.width, image.height)
        )
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(image.width * scale))
        canvas.height = Math.max(1, Math.round(image.height * scale))
        const context = canvas.getContext('2d')
        if (!context) {
          setError('ছবিটি প্রস্তুত করা যায়নি। অন্য ছবি নির্বাচন করুন।')
          return
        }

        context.fillStyle = '#fff'
        context.fillRect(0, 0, canvas.width, canvas.height)
        context.drawImage(image, 0, 0, canvas.width, canvas.height)
        onChange(canvas.toDataURL('image/jpeg', 0.82))
      }
      image.src = reader.result
    }
    reader.readAsDataURL(file)
  }

  return (
    <div>
      <label className="flex cursor-pointer items-center gap-4 rounded-2xl border border-dashed border-[#b8c5bb] p-4 hover:border-[#245C45] dark:border-[#45524b]">
        {value ? (
          <img
            src={value}
            alt="আপনার প্রোফাইল ছবির প্রিভিউ"
            className="h-16 w-16 rounded-full object-cover"
          />
        ) : (
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#245C45]/10 text-sm font-medium text-[#245C45] dark:text-[#8dceb4]">
            ছবি
          </span>
        )}
        <span>
          <span className="block text-sm font-medium">
            প্রোফাইল ছবি যোগ করুন
          </span>
          <span className="mt-1 block text-xs text-[#5f675f] dark:text-[#c9c2b4]">
            ঐচ্ছিক · সর্বোচ্চ ৫ এমবি
          </span>
        </span>
        <input
          type="file"
          accept="image/*"
          aria-label="প্রোফাইল ছবি নির্বাচন করুন"
          onChange={selectImage}
          className="sr-only"
        />
      </label>
      {error ? (
        <p className="mt-2 text-sm text-red-700 dark:text-red-300">{error}</p>
      ) : null}
    </div>
  )
}
