import app from "./app.js";
import prisma from "./db.js";

const PORT = process.env.PORT || 7900;

app.listen(PORT, async () => {
  console.log(`Erica backend running on http://localhost:${PORT}`);

  // Bagong start ng server = walang upload na tumatakbo. Ang mga naiwang "UPLOADED" ay naputol (restart habang nagpo-process).
  try {
    const { count } = await prisma.batch.updateMany({
      where: { status: "UPLOADED" },
      data: { status: "FAILED", error: "Interrupted: the server restarted while this scan was being processed. Upload it again." },
    });
    if (count) console.log(`🧹 Marked ${count} interrupted upload(s) as FAILED`);
  } catch (err) {
    console.warn("⚠️ Could not check for interrupted uploads:", err.message);
  }
});
