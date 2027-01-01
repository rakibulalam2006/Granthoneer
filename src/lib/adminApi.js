function queryString(parameters) {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(parameters || {})) {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, String(value))
    }
  }
  const value = query.toString()
  return value ? `?${value}` : ''
}

export function createAdminApi(request) {
  const adminRequest = (path, options) => request(`/api/admin${path}`, options)

  return {
    getOverview: (days) => adminRequest(`/overview${queryString({ days })}`),
    getUsers: (parameters) => adminRequest(`/users${queryString(parameters)}`),
    getUser: (id) => adminRequest(`/users/${encodeURIComponent(id)}`),
    updateUser: (id, changes) =>
      adminRequest(`/users/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(changes),
      }),
    deactivateUser: (id) =>
      adminRequest(`/users/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      }),
    getBooks: (parameters) => adminRequest(`/books${queryString(parameters)}`),
    getBook: (id) => adminRequest(`/books/${encodeURIComponent(id)}`),
    getBookHistory: (id) =>
      adminRequest(`/books/${encodeURIComponent(id)}/history`),
    updateBook: (id, changes) =>
      adminRequest(`/books/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(changes),
      }),
    approveBook: (id) =>
      adminRequest(`/books/${encodeURIComponent(id)}/approve`, {
        method: 'POST',
      }),
    rejectBook: (id, reason) =>
      adminRequest(`/books/${encodeURIComponent(id)}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      }),
    removeBook: (id) =>
      adminRequest(`/books/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      }),
    getCategories: () => adminRequest('/categories'),
    createCategory: (category) =>
      adminRequest('/categories', {
        method: 'POST',
        body: JSON.stringify(category),
      }),
    updateCategory: (name, category) =>
      adminRequest(`/categories/${encodeURIComponent(name)}`, {
        method: 'PATCH',
        body: JSON.stringify(category),
      }),
    deleteCategory: (name) =>
      adminRequest(`/categories/${encodeURIComponent(name)}`, {
        method: 'DELETE',
      }),
    getReviews: (parameters) =>
      adminRequest(`/reviews${queryString(parameters)}`),
    updateReview: (id, status) =>
      adminRequest(`/reviews/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    getReports: (parameters) =>
      adminRequest(`/reports${queryString(parameters)}`),
    updateReport: (id, status) =>
      adminRequest(`/reports/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    getActivities: (parameters) =>
      adminRequest(`/activities${queryString(parameters)}`),
    getSettings: () => adminRequest('/settings'),
    updateSettings: (settings) =>
      adminRequest('/settings', {
        method: 'PATCH',
        body: JSON.stringify(settings),
      }),
  }
}
