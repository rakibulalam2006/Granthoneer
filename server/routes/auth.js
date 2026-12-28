import { Router } from "express";
import { createHash, randomBytes } from "node:crypto";
import { getDatabase } from "../config/db.js";
import { hashPassword, verifyPassword } from "../lib/passwords.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
const collectionName = "users";
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const dummyPasswordHash = `scrypt$${"0".repeat(32)}$${"0".repeat(128)}`;

function publicUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    penName: user.penName,
    bio: user.bio,
    profileImage: user.profileImage,
  };
}

async function createSession(user) {
  const token = randomBytes(32).toString("hex");
  await getDatabase().collection("sessions").insertOne({
    userId: user._id,
    tokenHash: createHash("sha256").update(token).digest("hex"),
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });
  return token;
}

function validateRegistration(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return "নিবন্ধনের তথ্য সঠিক নয়।";
  }
  if (typeof body.name !== "string" || body.name.trim().length < 2 || body.name.trim().length > 100) {
    return "নাম ২ থেকে ১০০ অক্ষরের মধ্যে হতে হবে।";
  }
  if (typeof body.email !== "string" || body.email.trim().length > 254 || !emailPattern.test(body.email.trim())) {
    return "সঠিক ইমেইল দিন।";
  }
  if (typeof body.password !== "string" || body.password.length < 6 || body.password.length > 128) {
    return "পাসওয়ার্ড ৬ থেকে ১২৮ অক্ষরের মধ্যে হতে হবে।";
  }
  if (body.role !== "reader" && body.role !== "writer") {
    return "অ্যাকাউন্টের ধরন সঠিক নয়।";
  }
  if (body.role === "writer" && (typeof body.penName !== "string" || body.penName.trim().length < 2 || body.penName.trim().length > 100)) {
    return "লেখক নাম ২ থেকে ১০০ অক্ষরের মধ্যে হতে হবে।";
  }
  if (body.bio !== undefined && (typeof body.bio !== "string" || body.bio.length > 2000)) {
    return "পরিচিতি সর্বোচ্চ ২০০০ অক্ষরের হতে পারে।";
  }
  if (body.profileImage !== undefined && (typeof body.profileImage !== "string" || body.profileImage.length > 1_800_000)) {
    return "প্রোফাইল ছবিটি খুব বড়।";
  }

  return null;
}

router.post("/register", async (request, response) => {
  const validationError = validateRegistration(request.body);
  if (validationError) {
    return response.status(400).json({ message: validationError });
  }

  const { name, email, password, role, penName = "", bio = "", profileImage = "" } = request.body;
  const normalizedEmail = email.trim().toLowerCase();
  const users = getDatabase().collection(collectionName);

  try {
    const passwordHash = await hashPassword(password);
    const user = {
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role,
      penName: role === "writer" ? penName.trim() : "",
      bio: role === "writer" ? bio.trim() : "",
      profileImage,
      createdAt: new Date(),
    };
    const result = await users.insertOne(user);
    const savedUser = { ...user, _id: result.insertedId };
    const token = await createSession(savedUser);
    return response.status(201).json({
      user: publicUser(savedUser),
      token,
    });
  } catch (error) {
    if (error.code === 11000) {
      return response.status(409).json({ message: "এই ইমেইলে অ্যাকাউন্ট আছে। নতুন করে নিবন্ধন না করে প্রবেশ করুন।" });
    }
    console.error("User registration failed:", error);
    return response.status(500).json({ message: "নিবন্ধন সম্পন্ন করা যায়নি। পরে আবার চেষ্টা করুন।" });
  }
});

router.post("/login", async (request, response) => {
  const { email, password } = request.body ?? {};
  if (
    typeof email !== "string" ||
    email.trim().length > 254 ||
    !emailPattern.test(email.trim()) ||
    typeof password !== "string" ||
    password.length < 6 ||
    password.length > 128
  ) {
    return response.status(400).json({ message: "সঠিক ইমেইল ও পাসওয়ার্ড দিন।" });
  }

  try {
    const user = await getDatabase().collection(collectionName).findOne({
      email: email.trim().toLowerCase(),
    });
    const passwordMatches = await verifyPassword(password, user?.passwordHash ?? dummyPasswordHash);
    if (!user || !passwordMatches) {
      return response.status(401).json({ message: "ইমেইল বা পাসওয়ার্ড সঠিক নয়।" });
    }
    const token = await createSession(user);
    return response.status(200).json({ user: publicUser(user), token });
  } catch (error) {
    console.error("User login failed:", error);
    return response.status(500).json({ message: "প্রবেশ করা যায়নি। পরে আবার চেষ্টা করুন।" });
  }
});

router.post("/logout", requireAuth, async (request, response, next) => {
  try {
    await getDatabase().collection("sessions").deleteOne({ tokenHash: request.authTokenHash });
    return response.status(200).json({ message: "সফলভাবে বের হয়েছেন।" });
  } catch (error) {
    return next(error);
  }
});

router.get("/session", requireAuth, (request, response) => {
  return response.status(200).json({ user: publicUser(request.authUser) });
});

export default router;
