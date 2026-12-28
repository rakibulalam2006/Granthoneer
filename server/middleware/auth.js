import { createHash } from "node:crypto";
import { getDatabase } from "../config/db.js";

export async function requireAuth(request, response, next) {
  const token = request.get("authorization")?.match(/^Bearer ([a-f\d]{64})$/i)?.[1];
  if (!token) {
    return response.status(401).json({ message: "এই কাজের জন্য প্রবেশ করুন।" });
  }

  try {
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const session = await getDatabase().collection("sessions").findOne({
      tokenHash,
      expiresAt: { $gt: new Date() },
    });
    if (!session) {
      return response.status(401).json({ message: "আপনার সেশন শেষ হয়েছে। আবার প্রবেশ করুন।" });
    }

    const user = await getDatabase().collection("users").findOne({ _id: session.userId });
    if (!user) {
      return response.status(401).json({ message: "অ্যাকাউন্টটি পাওয়া যায়নি। আবার প্রবেশ করুন।" });
    }

    request.authUser = user;
    request.authTokenHash = tokenHash;
    return next();
  } catch (error) {
    return next(error);
  }
}

export function requireWriter(request, response, next) {
  if (request.authUser?.role !== "writer") {
    return response.status(403).json({ message: "শুধু লেখক এই কাজটি করতে পারবেন।" });
  }
  return next();
}
