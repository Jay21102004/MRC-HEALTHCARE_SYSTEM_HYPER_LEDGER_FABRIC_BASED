require("dotenv").config();
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");
const { connectDB } = require("./db");
const { applySecurity } = require("./config/security");
const { seedDemoUsers } = require("./services/seedDemoUsers");

const authRoutes = require("./routes/authRoutes");
const consentRoutes = require("./routes/consentRoutes");
const recordRoutes = require("./routes/recordRoutes");
const claimRoutes = require("./routes/claimRoutes");
const auditRoutes = require("./routes/auditRoutes");
const ledgerRoutes = require("./routes/ledgerRoutes");
const workflowRoutes = require("./routes/workflowRoutes");

const app = express();

app.use(cors());
applySecurity(app);
app.use(morgan("dev"));
app.use(cookieParser());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "mrc-backend", ledgerMode: "simulated" });
});

app.use("/api/auth", authRoutes);
app.use("/api/consents", consentRoutes);
app.use("/api/records", recordRoutes);
app.use("/api/claims", claimRoutes);
app.use("/api/audit", auditRoutes);
app.use("/api/ledger", ledgerRoutes);
app.use("/api/workflows", workflowRoutes);

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ message: "Internal server error" });
});

async function bootstrap() {
  try {
    await connectDB(process.env.MONGO_URI);
    await seedDemoUsers();
    const port = process.env.PORT || 5000;
    app.listen(port, () => {
      console.log(`Backend running on port ${port}`);
    });
  } catch (error) {
    console.error("Failed to start backend:", error.message);
    process.exit(1);
  }
}

bootstrap();
