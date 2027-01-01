import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import Layout from './components/Layout'
import { LibraryProvider } from './context/LibraryContext'
import { ThemeProvider } from './context/ThemeContext'
import RequireAuth from './components/RequireAuth'
import AdminLayout from './components/admin/AdminLayout'
import AdminBooks from './pages/admin/AdminBooks'
import AdminCategories from './pages/admin/AdminCategories'
import AdminModeration from './pages/admin/AdminModeration'
import AdminOverview from './pages/admin/AdminOverview'
import AdminSettings from './pages/admin/AdminSettings'
import AdminUsers from './pages/admin/AdminUsers'
import AddBook from './pages/AddBook'
import BookDetail from './pages/BookDetail'
import BookReader from './pages/BookReader'
import Books from './pages/Books'
import Home from './pages/Home'
import Login from './pages/Login'
import NotFound from './pages/NotFound'
import Register from './pages/Register'
import ReaderDashboard from './pages/ReaderDashboard'
import ReaderRegister from './pages/ReaderRegister'
import WriterDashboard from './pages/WriterDashboard'
import WriterRegister from './pages/WriterRegister'
import WriterDetail from './pages/WriterDetail'
import Writers from './pages/Writers'

export default function App() {
  return (
    <ThemeProvider>
      <LibraryProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/register/reader" element={<ReaderRegister />} />
              <Route path="/register/writer" element={<WriterRegister />} />
            </Route>
            <Route element={<RequireAuth />}>
              <Route path="/books/:id/read" element={<BookReader />} />
              <Route element={<Layout />}>
                <Route path="/books" element={<Books />} />
                <Route path="/books/:id" element={<BookDetail />} />
                <Route path="/writers" element={<Writers />} />
                <Route path="/writers/:id" element={<WriterDetail />} />
                <Route path="/reader/dashboard" element={<ReaderDashboard />} />
                <Route path="/writer/dashboard" element={<WriterDashboard />} />
                <Route path="/writer/books/new" element={<AddBook />} />
                <Route path="/writer/books/:id/edit" element={<AddBook />} />
                <Route path="*" element={<NotFound />} />
              </Route>
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<AdminOverview />} />
                <Route path="users" element={<AdminUsers />} />
                <Route path="books" element={<AdminBooks />} />
                <Route path="reviews-reports" element={<AdminModeration />} />
                <Route path="categories" element={<AdminCategories />} />
                <Route path="settings" element={<AdminSettings />} />
              </Route>
            </Route>
          </Routes>
          <ToastContainer
            position="top-center"
            autoClose={3500}
            closeOnClick
            pauseOnHover
          />
        </BrowserRouter>
      </LibraryProvider>
    </ThemeProvider>
  )
}
