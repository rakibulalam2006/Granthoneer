import { useEffect, useState } from 'react'
import { useLibrary } from '../../context/LibraryContext'
import {
  AdminNotice,
  AdminPageHeader,
  AdminPanel,
} from '../../components/admin/AdminUI'

const fieldClass =
  'w-full rounded-xl border border-[#e6e1d6] bg-white px-3 py-2.5 text-sm dark:border-[#2c3531] dark:bg-[#121614]'

export default function AdminSettings() {
  const { user, adminApi, changePassword } = useLibrary()
  const [settings, setSettings] = useState(null)
  const [loadingSettings, setLoadingSettings] = useState(true)
  const [savingSettings, setSavingSettings] = useState(false)
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [savingPassword, setSavingPassword] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let active = true
    adminApi
      .getSettings()
      .then((result) => {
        if (active) setSettings(result.settings)
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || 'Settings আনা যায়নি।')
      })
      .finally(() => {
        if (active) setLoadingSettings(false)
      })
    return () => {
      active = false
    }
  }, [adminApi])

  async function saveSettings(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    setSavingSettings(true)
    try {
      const result = await adminApi.updateSettings(settings)
      setSettings(result.settings)
      setSuccess('Platform settings সংরক্ষিত হয়েছে।')
    } catch (saveError) {
      setError(saveError.message || 'Settings সংরক্ষণ করা যায়নি।')
    } finally {
      setSavingSettings(false)
    }
  }

  async function updatePassword(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    if (passwords.newPassword !== passwords.confirmPassword) {
      setError('নতুন পাসওয়ার্ড দুটি এক নয়।')
      return
    }
    if (
      passwords.newPassword.length < 6 ||
      passwords.newPassword.length > 128
    ) {
      setError('নতুন পাসওয়ার্ড ৬–১২৮ অক্ষরের মধ্যে হতে হবে।')
      return
    }
    setSavingPassword(true)
    try {
      const result = await changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      })
      setSuccess(result.message)
      setPasswords({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      })
    } catch (saveError) {
      setError(saveError.message || 'Password পরিবর্তন করা যায়নি।')
    } finally {
      setSavingPassword(false)
    }
  }

  return (
    <div>
      <AdminPageHeader
        title="Admin profile & settings"
        description="Manage your administrator account and platform-level registration options."
      />
      <AdminNotice error={error} success={success} />

      <div className="grid gap-4 xl:grid-cols-2">
        <AdminPanel>
          <h2 className="font-semibold">Admin profile</h2>
          <div className="mt-4 flex items-center gap-4">
            {user.profileImage ? (
              <img
                src={user.profileImage}
                alt=""
                className="h-16 w-16 rounded-full object-cover"
              />
            ) : (
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#245C45]/10 text-xl font-semibold text-[#245C45] dark:text-[#8dceb4]">
                {user.name?.trim()?.[0] || 'A'}
              </span>
            )}
            <div>
              <p className="font-medium">{user.name}</p>
              <p className="text-sm text-[#5f675f] dark:text-[#c9c2b4]">
                {user.email}
              </p>
              <p className="mt-1 text-xs font-medium text-[#245C45] dark:text-[#8dceb4]">
                Administrator
              </p>
            </div>
          </div>
          <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
            Admin role শুধু অনুমোদিত MongoDB manual update-এর মাধ্যমে সেট করা
            যায়। Public registration থেকে Admin account তৈরি করা যায় না।
          </p>
        </AdminPanel>

        <AdminPanel>
          <h2 className="font-semibold">Change password</h2>
          <p className="mt-1 text-sm text-[#5f675f] dark:text-[#c9c2b4]">
            Current password যাচাই করে নতুন password সংরক্ষণ করা হবে। অন্য
            session বন্ধ হবে।
          </p>
          <form onSubmit={updatePassword} className="mt-4 space-y-3">
            {[
              ['currentPassword', 'Current password'],
              ['newPassword', 'New password'],
              ['confirmPassword', 'Confirm new password'],
            ].map(([field, label]) => (
              <label key={field} className="block text-sm font-medium">
                {label}
                <input
                  type="password"
                  value={passwords[field]}
                  onChange={(event) =>
                    setPasswords((current) => ({
                      ...current,
                      [field]: event.target.value,
                    }))
                  }
                  minLength={field === 'currentPassword' ? undefined : 6}
                  maxLength={128}
                  required
                  className={`${fieldClass} mt-1.5`}
                />
              </label>
            ))}
            <button
              type="submit"
              disabled={savingPassword}
              className="rounded-xl bg-[#245C45] px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60"
            >
              {savingPassword ? 'Updating…' : 'Change password'}
            </button>
          </form>
        </AdminPanel>

        <AdminPanel className="xl:col-span-2">
          <h2 className="font-semibold">Platform settings</h2>
          <p className="mt-1 text-sm text-[#5f675f] dark:text-[#c9c2b4]">
            Choose whether new readers and writers can register.
          </p>
          {loadingSettings ? (
            <p className="py-6 text-sm text-[#5f675f] dark:text-[#c9c2b4]">
              Settings লোড হচ্ছে…
            </p>
          ) : settings ? (
            <form
              onSubmit={saveSettings}
              className="mt-4 flex flex-wrap items-end justify-between gap-4"
            >
              <div className="space-y-3">
                {[
                  ['readerRegistrationEnabled', 'Allow reader registration'],
                  ['writerRegistrationEnabled', 'Allow writer registration'],
                ].map(([field, label]) => (
                  <label
                    key={field}
                    className="flex items-center gap-3 text-sm"
                  >
                    <input
                      type="checkbox"
                      checked={settings[field]}
                      onChange={(event) =>
                        setSettings((current) => ({
                          ...current,
                          [field]: event.target.checked,
                        }))
                      }
                      className="h-4 w-4 accent-[#245C45]"
                    />
                    {label}
                  </label>
                ))}
              </div>
              <button
                type="submit"
                disabled={savingSettings}
                className="rounded-xl bg-[#245C45] px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60"
              >
                {savingSettings ? 'Saving…' : 'Save settings'}
              </button>
            </form>
          ) : (
            <p className="mt-4 text-sm text-[#5f675f] dark:text-[#c9c2b4]">
              Settings পাওয়া যায়নি।
            </p>
          )}
        </AdminPanel>
      </div>
    </div>
  )
}
