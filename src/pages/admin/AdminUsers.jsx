import { useDeferredValue, useEffect, useState } from 'react'
import {
  AdminEmpty,
  AdminNotice,
  AdminPageHeader,
  AdminPagination,
  AdminPanel,
  AdminStatus,
} from '../../components/admin/AdminUI'
import { useLibrary } from '../../context/LibraryContext'

const fieldClass =
  'rounded-xl border border-[#e6e1d6] bg-white px-3 py-2 text-sm dark:border-[#2c3531] dark:bg-[#1c2420]'

export default function AdminUsers() {
  const { adminApi } = useLibrary()
  const [query, setQuery] = useState('')
  const search = useDeferredValue(query.trim())
  const [role, setRole] = useState('')
  const [status, setStatus] = useState('')
  const [sortBy, setSortBy] = useState('createdAt')
  const [sortOrder, setSortOrder] = useState('desc')
  const [page, setPage] = useState(1)
  const [result, setResult] = useState(null)
  const [selected, setSelected] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let active = true
    adminApi
      .getUsers({ page, pageSize: 15, search, role, status, sortBy, sortOrder })
      .then((response) => {
        if (active) {
          setError('')
          setResult(response)
        }
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || 'Users আনা যায়নি।')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [adminApi, page, search, role, status, sortBy, sortOrder])

  async function reload() {
    setResult(
      await adminApi.getUsers({
        page,
        pageSize: 15,
        search,
        role,
        status,
        sortBy,
        sortOrder,
      })
    )
  }

  async function updateUser(user, changes) {
    setError('')
    setSuccess('')
    setBusyId(user.id)
    try {
      const response = await adminApi.updateUser(user.id, changes)
      setSuccess(`${response.user.name} account update হয়েছে।`)
      await reload()
      if (selected?.user.id === user.id) {
        setSelected((current) => ({ ...current, user: response.user }))
      }
    } catch (actionError) {
      setError(actionError.message || 'User update করা যায়নি।')
    } finally {
      setBusyId('')
    }
  }

  async function deactivateUser(user) {
    if (
      !window.confirm(
        `${user.name}-এর account deactivate করবেন? তাঁর account history ও books রাখা হবে।`
      )
    ) {
      return
    }
    setError('')
    setSuccess('')
    setBusyId(user.id)
    try {
      const response = await adminApi.deactivateUser(user.id)
      setSuccess(response.message)
      setSelected(null)
      await reload()
    } catch (actionError) {
      setError(actionError.message || 'Account deactivate করা যায়নি।')
    } finally {
      setBusyId('')
    }
  }

  async function inspectUser(user) {
    setSelected({ loading: true, user })
    try {
      setSelected(await adminApi.getUser(user.id))
    } catch (loadError) {
      setSelected({ user, error: loadError.message })
    }
  }

  return (
    <div>
      <AdminPageHeader
        title="User management"
        description="Search, filter, inspect and manage reader, writer and administrator accounts."
      />
      <AdminNotice error={error} success={success} />

      <AdminPanel>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <label className="md:col-span-2 xl:col-span-1">
            <span className="sr-only">Search users</span>
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setLoading(true)
                setQuery(event.target.value)
                setPage(1)
              }}
              placeholder="Name, pen name or email"
              className={`${fieldClass} w-full`}
            />
          </label>
          <select
            aria-label="Filter by role"
            value={role}
            onChange={(event) => {
              setLoading(true)
              setRole(event.target.value)
              setPage(1)
            }}
            className={fieldClass}
          >
            <option value="">All roles</option>
            <option value="reader">Reader</option>
            <option value="writer">Writer</option>
            <option value="admin">Admin</option>
          </select>
          <select
            aria-label="Filter by account status"
            value={status}
            onChange={(event) => {
              setLoading(true)
              setStatus(event.target.value)
              setPage(1)
            }}
            className={fieldClass}
          >
            <option value="">All account statuses</option>
            <option value="active">Active</option>
            <option value="deactivated">Deactivated</option>
          </select>
          <select
            aria-label="Sort users by"
            value={sortBy}
            onChange={(event) => {
              setLoading(true)
              setSortBy(event.target.value)
            }}
            className={fieldClass}
          >
            <option value="createdAt">Join date</option>
            <option value="name">Name</option>
            <option value="email">Email</option>
            <option value="role">Role</option>
          </select>
          <select
            aria-label="Sort order"
            value={sortOrder}
            onChange={(event) => {
              setLoading(true)
              setSortOrder(event.target.value)
            }}
            className={fieldClass}
          >
            <option value="desc">Newest first</option>
            <option value="asc">Oldest / A–Z</option>
          </select>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="border-b border-[#e6e1d6] text-xs uppercase text-[#5f675f] dark:border-[#2c3531] dark:text-[#c9c2b4]">
              <tr>
                <th className="px-3 py-3 font-medium">User</th>
                <th className="px-3 py-3 font-medium">Role</th>
                <th className="px-3 py-3 font-medium">Status</th>
                <th className="px-3 py-3 font-medium">Joined</th>
                <th className="px-3 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e6e1d6] dark:divide-[#2c3531]">
              {result?.users.map((user) => (
                <tr key={user.id}>
                  <td className="px-3 py-3">
                    <button
                      type="button"
                      onClick={() => void inspectUser(user)}
                      className="text-left hover:text-[#245C45] dark:hover:text-[#8dceb4]"
                    >
                      <span className="block font-medium">{user.name}</span>
                      <span className="block text-xs text-[#5f675f] dark:text-[#c9c2b4]">
                        {user.email}
                        {user.penName ? ` · ${user.penName}` : ''}
                      </span>
                    </button>
                  </td>
                  <td className="px-3 py-3">
                    <AdminStatus status={user.role} />
                  </td>
                  <td className="px-3 py-3">
                    <AdminStatus status={user.status} />
                  </td>
                  <td className="px-3 py-3 text-xs text-[#5f675f] dark:text-[#c9c2b4]">
                    {user.createdAt
                      ? new Date(user.createdAt).toLocaleDateString()
                      : '—'}
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      <select
                        aria-label={`Set ${user.name} role`}
                        value={user.role}
                        disabled={busyId === user.id}
                        onChange={(event) =>
                          void updateUser(user, { role: event.target.value })
                        }
                        className={`${fieldClass} px-2 py-1.5 text-xs disabled:opacity-60`}
                      >
                        <option value="reader">Reader</option>
                        <option value="writer">Writer</option>
                        <option value="admin">Admin</option>
                      </select>
                      <button
                        type="button"
                        disabled={busyId === user.id}
                        onClick={() =>
                          void updateUser(user, {
                            status:
                              user.status === 'active'
                                ? 'deactivated'
                                : 'active',
                          })
                        }
                        className="rounded-lg border border-[#e6e1d6] px-2 py-1.5 text-xs disabled:opacity-50 dark:border-[#2c3531]"
                      >
                        {user.status === 'active' ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === user.id}
                        onClick={() => void deactivateUser(user)}
                        className="rounded-lg border border-red-300 px-2 py-1.5 text-xs text-red-700 disabled:opacity-50 dark:border-red-900 dark:text-red-300"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {loading ? (
            <p className="py-8 text-center text-sm text-[#5f675f] dark:text-[#c9c2b4]">
              Users লোড হচ্ছে…
            </p>
          ) : !result?.users.length ? (
            <div className="py-4">
              <AdminEmpty>এই filter-এ কোনো user নেই।</AdminEmpty>
            </div>
          ) : null}
        </div>
        <AdminPagination
          pagination={result?.pagination}
          onPageChange={(nextPage) => {
            setLoading(true)
            setPage(nextPage)
          }}
        />
      </AdminPanel>

      {selected ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelected(null)
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-user-heading"
            className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#e6e1d6] bg-white p-5 shadow-xl dark:border-[#2c3531] dark:bg-[#1c2420]"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm text-[#245C45] dark:text-[#8dceb4]">
                  User profile
                </p>
                <h2
                  id="admin-user-heading"
                  className="mt-1 text-xl font-semibold"
                >
                  {selected.user.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close profile"
                className="rounded-lg px-2 py-1 text-lg"
              >
                ×
              </button>
            </div>
            {selected.loading ? (
              <p className="py-8 text-sm">Profile লোড হচ্ছে…</p>
            ) : selected.error ? (
              <AdminNotice error={selected.error} />
            ) : (
              <div className="mt-4 space-y-3 text-sm">
                {selected.user.profileImage ? (
                  <img
                    src={selected.user.profileImage}
                    alt=""
                    className="h-20 w-20 rounded-full object-cover"
                  />
                ) : null}
                <p>Email: {selected.user.email}</p>
                <p>
                  Role: <AdminStatus status={selected.user.role} />
                </p>
                <p>
                  Status: <AdminStatus status={selected.user.status} />
                </p>
                <p>Pen name: {selected.user.penName || '—'}</p>
                <p className="whitespace-pre-wrap">
                  Bio: {selected.user.bio || '—'}
                </p>
                <p>
                  Joined:{' '}
                  {selected.user.createdAt
                    ? new Date(selected.user.createdAt).toLocaleString()
                    : '—'}
                </p>
                {selected.activityCounts ? (
                  <p>
                    Books {selected.activityCounts.books} · Reviews{' '}
                    {selected.activityCounts.reviews} · Reports submitted{' '}
                    {selected.activityCounts.reports}
                  </p>
                ) : null}
              </div>
            )}
          </section>
        </div>
      ) : null}
    </div>
  )
}
