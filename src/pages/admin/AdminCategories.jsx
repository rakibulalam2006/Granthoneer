import { useEffect, useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import {
  AdminEmpty,
  AdminNotice,
  AdminPageHeader,
  AdminPanel,
} from '../../components/admin/AdminUI'
import { useLibrary } from '../../context/LibraryContext'

const fieldClass =
  'w-full rounded-xl border border-[#e6e1d6] bg-white px-3 py-2.5 text-sm dark:border-[#2c3531] dark:bg-[#121614]'

export default function AdminCategories() {
  const { adminApi } = useLibrary()
  const [categories, setCategories] = useState([])
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [editing, setEditing] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function loadCategories() {
    const result = await adminApi.getCategories()
    setCategories(result.categories)
  }

  useEffect(() => {
    let active = true
    adminApi
      .getCategories()
      .then((result) => {
        if (active) setCategories(result.categories)
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || 'Categories আনা যায়নি।')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [adminApi])

  function resetForm() {
    setName('')
    setDescription('')
    setEditing('')
  }

  function startEdit(category) {
    setName(category.name)
    setDescription(category.description || '')
    setEditing(category.name)
    setError('')
    setSuccess('')
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    setSaving(true)
    try {
      if (editing) {
        await adminApi.updateCategory(editing, { name, description })
        setSuccess('Category update হয়েছে।')
      } else {
        await adminApi.createCategory({ name, description })
        setSuccess('নতুন category তৈরি হয়েছে।')
      }
      resetForm()
      await loadCategories()
    } catch (saveError) {
      setError(saveError.message || 'Category সংরক্ষণ করা যায়নি।')
    } finally {
      setSaving(false)
    }
  }

  async function deleteCategory(category) {
    if (!window.confirm(`“${category.name}” category মুছবেন?`)) return
    setError('')
    setSuccess('')
    try {
      const result = await adminApi.deleteCategory(category.name)
      setSuccess(result.message)
      await loadCategories()
    } catch (deleteError) {
      setError(deleteError.message || 'Category মুছে ফেলা যায়নি।')
    }
  }

  return (
    <div>
      <AdminPageHeader
        title="Category management"
        description="Manage the categories writers can assign to books. A category in use cannot be removed or renamed."
      />
      <AdminNotice error={error} success={success} />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <AdminPanel>
          <h2 className="mb-4 font-semibold">Book categories</h2>
          {loading ? (
            <p className="py-8 text-center text-sm">Categories লোড হচ্ছে…</p>
          ) : categories.length ? (
            <div className="divide-y divide-[#e6e1d6] dark:divide-[#2c3531]">
              {categories.map((category) => (
                <article
                  key={category.name}
                  className="flex flex-wrap items-center justify-between gap-3 py-4"
                >
                  <div className="min-w-0">
                    <h3 className="font-medium">{category.name}</h3>
                    <p className="mt-1 text-sm text-[#5f675f] dark:text-[#c9c2b4]">
                      {category.description || 'No description'}
                    </p>
                    <p className="mt-1 text-xs text-[#5f675f] dark:text-[#c9c2b4]">
                      {category.bookCount} books
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(category)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#e6e1d6] px-3 py-2 text-xs dark:border-[#2c3531]"
                    >
                      <Pencil size={14} />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteCategory(category)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:text-red-300"
                    >
                      <Trash2 size={14} />
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <AdminEmpty>কোনো category পাওয়া যায়নি।</AdminEmpty>
          )}
        </AdminPanel>

        <AdminPanel>
          <div className="flex items-center gap-2">
            {editing ? <Pencil size={17} /> : <Plus size={18} />}
            <h2 className="font-semibold">
              {editing ? 'Edit category' : 'Create category'}
            </h2>
          </div>
          <form onSubmit={submit} className="mt-4 space-y-4">
            <label className="block text-sm font-medium">
              Category name
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                minLength={2}
                maxLength={100}
                required
                className={`${fieldClass} mt-1.5`}
              />
            </label>
            <label className="block text-sm font-medium">
              Description
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={500}
                rows={4}
                className={`${fieldClass} mt-1.5`}
              />
            </label>
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-[#245C45] px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60"
            >
              {saving
                ? 'Saving…'
                : editing
                  ? 'Save changes'
                  : 'Create category'}
            </button>
            {editing ? (
              <button
                type="button"
                onClick={resetForm}
                className="w-full rounded-xl border border-[#e6e1d6] px-4 py-2.5 text-sm dark:border-[#2c3531]"
              >
                Cancel edit
              </button>
            ) : null}
          </form>
        </AdminPanel>
      </div>
    </div>
  )
}
