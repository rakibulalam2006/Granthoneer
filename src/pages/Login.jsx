import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import TextField from "../components/TextField";
import { useLibrary } from "../context/LibraryContext";

export default function Login() {
  const { user, login } = useLibrary();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState(() => ({ email: searchParams.get("email") || "", password: "" }));
  const [error, setError] = useState("");

  if (user) return <Navigate to="/" replace />;

  function update(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (!form.email.includes("@") || form.password.length < 6) {
      setError("সঠিক ইমেইল দিন এবং পাসওয়ার্ড অন্তত ৬ অক্ষরের করুন।");
      return;
    }
    try {
      await login(form);
      navigate("/");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <form onSubmit={submit} className="space-y-4 rounded-3xl border border-[#e6e1d6] bg-white p-6 dark:border-[#2c3531] dark:bg-[#1c2420]">
        <h1 className="text-2xl font-semibold">প্রবেশ</h1>
        <p className="text-sm leading-7 text-[#5f675f] dark:text-[#c9c2b4]">
          আপনার নিবন্ধিত ইমেইল ও পাসওয়ার্ড দিয়ে প্রবেশ করুন।
        </p>
        <TextField label="ইমেইল" name="email" type="email" value={form.email} onChange={update} required />
        <TextField label="পাসওয়ার্ড" name="password" type="password" value={form.password} onChange={update} required />
        {error ? <p className="text-sm text-red-700 dark:text-red-300">{error}</p> : null}
        <button type="submit" className="w-full rounded-xl bg-[#245C45] py-3 text-sm font-medium text-white hover:bg-[#1b4634]">
          প্রবেশ করুন
        </button>
        <p className="text-sm">
          অ্যাকাউন্ট নেই? <Link to="/register" className="font-medium text-[#245C45] dark:text-[#8dceb4]">নিবন্ধন</Link>
        </p>
      </form>
    </div>
  );
}
