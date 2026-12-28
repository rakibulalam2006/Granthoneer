import "dotenv/config";
import cors from "cors";
import express from "express";
import { fileURLToPath } from "node:url";
import { closeDatabaseConnection, connectToDatabase, getDatabase } from "./config/db.js";
import authRouter from "./routes/auth.js";
import booksRouter from "./routes/books.js";
import libraryRouter from "./routes/library.js";
import { seedLibraryCollections } from "./lib/library.js";

const app = express();
const port = 3000;

app.use(cors());
app.use(express.json({ limit: "6mb" }));
app.use("/uploads", express.static(fileURLToPath(new URL("./uploads/", import.meta.url)), {
  dotfiles: "deny",
  maxAge: "7d",
  setHeaders: (response) => response.setHeader("X-Content-Type-Options", "nosniff"),
}));
app.use("/api/auth", authRouter);
app.use("/api/books", booksRouter);
app.use("/api/library", libraryRouter);

app.get("/api/health", async (_request, response) => {
  try {
    await getDatabase().command({ ping: 1 });
    response.status(200).json({ status: "ok", database: "connected" });
  } catch (error) {
    console.error("Health check database ping failed:", error);
    response.status(503).json({ status: "error", database: "disconnected" });
  }
});

app.use((error, _request, response, next) => {
  if (error.type === "entity.too.large") {
    return response.status(413).json({ message: "অনুরোধের তথ্য নির্ধারিত সীমার চেয়ে বড়।" });
  }
  if (error.code === "LIMIT_FILE_SIZE") {
    return response.status(413).json({ message: "প্রচ্ছদের ছবি সর্বোচ্চ ৫ MB হতে পারে।" });
  }
  if (error instanceof Error && error.name === "BookValidationError") {
    return response.status(400).json({ message: error.message });
  }
  if (error.name === "MulterError") {
    return response.status(400).json({ message: "একটি বৈধ PNG, JPEG অথবা WebP প্রচ্ছদ ছবি দিন।" });
  }
  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return response.status(400).json({ message: "JSON তথ্য সঠিক নয়।" });
  }
  if (response.headersSent) {
    return next(error);
  }
  console.error("Unhandled request error:", error);
  return response.status(500).json({ message: "সার্ভারে সমস্যা হয়েছে। পরে আবার চেষ্টা করুন।" });
});

async function startServer() {
  try {
    await connectToDatabase();
    await getDatabase().collection("users").createIndex({ email: 1 }, { unique: true });
    await getDatabase().collection("sessions").createIndex({ tokenHash: 1 }, { unique: true });
    await getDatabase().collection("sessions").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    await getDatabase().collection("books").createIndex({ id: 1 }, { unique: true });
    await getDatabase().collection("books").createIndex({ ownerId: 1, updatedAt: -1 });
    await seedLibraryCollections();
    app.listen(port, () => {
      console.log(`Granthoneer backend listening on port ${port}`);
    });
  } catch (error) {
    console.error("Failed to initialize the backend database:", error);
    process.exitCode = 1;
  }
}

process.on("SIGINT", async () => {
  await closeDatabaseConnection();
  process.exit();
});

process.on("SIGTERM", async () => {
  await closeDatabaseConnection();
  process.exit();
});

await startServer();
