const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateRegistration(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return 'নিবন্ধনের তথ্য সঠিক নয়।'
  }
  if (
    typeof body.name !== 'string' ||
    body.name.trim().length < 2 ||
    body.name.trim().length > 100
  ) {
    return 'নাম ২ থেকে ১০০ অক্ষরের মধ্যে হতে হবে।'
  }
  if (
    typeof body.email !== 'string' ||
    body.email.trim().length > 254 ||
    !emailPattern.test(body.email.trim())
  ) {
    return 'সঠিক ইমেইল দিন।'
  }
  if (
    typeof body.password !== 'string' ||
    body.password.length < 6 ||
    body.password.length > 128
  ) {
    return 'পাসওয়ার্ড ৬ থেকে ১২৮ অক্ষরের মধ্যে হতে হবে।'
  }
  if (body.role !== 'reader' && body.role !== 'writer') {
    return 'অ্যাকাউন্টের ধরন সঠিক নয়।'
  }
  if (
    body.role === 'writer' &&
    (typeof body.penName !== 'string' ||
      body.penName.trim().length < 2 ||
      body.penName.trim().length > 100)
  ) {
    return 'লেখক নাম ২ থেকে ১০০ অক্ষরের মধ্যে হতে হবে।'
  }
  if (
    body.bio !== undefined &&
    (typeof body.bio !== 'string' || body.bio.length > 2000)
  ) {
    return 'পরিচিতি সর্বোচ্চ ২০০০ অক্ষরের হতে পারে।'
  }
  if (
    body.profileImage !== undefined &&
    (typeof body.profileImage !== 'string' ||
      body.profileImage.length > 1_800_000)
  ) {
    return 'প্রোফাইল ছবিটি খুব বড়।'
  }

  return null
}
