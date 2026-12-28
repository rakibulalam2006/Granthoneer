import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import ProfileImageField from "../components/ProfileImageField";
import TextField from "../components/TextField";
import { useLibrary } from "../context/LibraryContext";

export default function ReaderRegister() {
  const { user, register } = useLibrary();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "", profileImage: "" });
  const [error, setError] = useState("");
  const [accountExists, setAccountExists] = useState(false);

  if (user) return <Navigate to="/" replace />;

  function update(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setAccountExists(false);
    if (form.name.trim().length < 2) {
      setError("নাম অন্তত ২ অক্ষরের হতে হবে।");
      return;
    }
    if (!form.email.includes("@")) {
      setError("সঠিক ইমেইল দিন।");
      return;
    }
    if (form.password.length < 6) {
      setError("পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।");
      return;
    }
    if (form.password !== form.confirm) {
      setError("পাসওয়ার্ড দুটি এক নয়।");
      return;
    }
    try {
      await register({ ...form, role: "reader" });
      navigate("/");
    } catch (err) {
      setError(err.message);
      setAccountExists(err.status === 409);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <form onSubmit={submit} className="space-y-4 rounded-3xl border border-[#e6e1d6] bg-white p-6 dark:border-[#2c3531] dark:bg-[#1c2420]">
        <p className="text-sm font-medium text-[#245C45] dark:text-[#8dceb4]">পাঠক অ্যাকাউন্ট</p>
        <h1 className="text-2xl font-semibold">পাঠক নিবন্ধন</h1>
        <p className="text-sm leading-7 text-[#5f675f] dark:text-[#c9c2b4]">
          বুকমার্ক ও পড়ার তালিকার জন্য আপনার অ্যাকাউন্ট তৈরি করুন।
        </p>
        <ProfileImageField
          value={form.profileImage}
          onChange={(profileImage) => setForm((current) => ({ ...current, profileImage }))}
        />
        <TextField label="নাম" name="name" value={form.name} onChange={update} required />
        <TextField label="ইমেইল" name="email" type="email" value={form.email} onChange={update} required />
        <TextField label="পাসওয়ার্ড" name="password" type="password" value={form.password} onChange={update} required />
        <TextField label="পাসওয়ার্ড আবার" name="confirm" type="password" value={form.confirm} onChange={update} required />
        {error ? <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p> : null}
        {accountExists ? (
          <Link to={`/login?email=${encodeURIComponent(form.email.trim())}`} className="inline-flex text-sm font-medium text-[#245C45] underline dark:text-[#8dceb4]">
            এই ইমেইল দিয়ে প্রবেশ করুন
          </Link>
        ) : null}
        <button type="submit" className="w-full rounded-xl bg-[#245C45] py-3 text-sm font-medium text-white hover:bg-[#1b4634]">
          পাঠক অ্যাকাউন্ট তৈরি করুন
        </button>
        <p className="text-sm">
          লেখক অ্যাকাউন্ট তৈরি করবেন?{" "}
          <Link to="/register/writer" className="font-medium text-[#245C45] dark:text-[#8dceb4]">এখানে যান</Link>
        </p>
      </form>
    </div>
  );
}
