// server.js
require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");

const app = express();

// === Middlewares ===
// For JSON bodies
app.use(express.json());
// For x-www-form-urlencoded bodies (often used by Qualtrics)
app.use(express.urlencoded({ extended: true }));

// === MongoDB Connection ===
mongoose
    .connect(process.env.MONGODB_URI, {
        useNewUrlParser: true,
        useUnifiedTopology: true,
    })
    .then(() => console.log("✅ Connected to MongoDB"))
    .catch((err) => {
        console.error("❌ MongoDB connection error:", err);
        process.exit(1);
    });

// === Mongoose Schema & Model ===
const surveySchema = new mongoose.Schema(
    {
        orderId: {
            type: String,
            required: true,
            trim: true,
        },
        surveyCompleted: {
            type: Boolean,
            required: true,
        },
    },
    { timestamps: true }
);

const Survey = mongoose.model("Survey", surveySchema);

// === POST API ===
// URL example: POST http://localhost:4000/api/survey
app.post("/api/survey", async (req, res) => {
    try {
        let { orderId, surveyCompleted } = req.body;

        // Basic validation
        if (!orderId || surveyCompleted === undefined) {
            return res.status(400).json({
                success: false,
                message: "orderId and surveyCompleted are required",
            });
        }

        // Handle "yes"/"no" or boolean
        if (typeof surveyCompleted === "string") {
            surveyCompleted = surveyCompleted.toLowerCase();
            if (surveyCompleted === "yes" || surveyCompleted === "true") {
                surveyCompleted = true;
            } else if (surveyCompleted === "no" || surveyCompleted === "false") {
                surveyCompleted = false;
            } else {
                return res.status(400).json({
                    success: false,
                    message: "surveyCompleted must be yes/no or true/false",
                });
            }
        }

        const surveyDoc = new Survey({
            orderId,
            surveyCompleted,
        });

        await surveyDoc.save();

        return res.status(201).json({
            success: true,
            message: "Survey status saved successfully",
            data: {
                id: surveyDoc._id,
                orderId: surveyDoc.orderId,
                surveyCompleted: surveyDoc.surveyCompleted,
            },
        });
    } catch (err) {
        console.error("Error saving survey:", err);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
});

// === Health Check (optional) ===
app.get("/", (req, res) => {
    res.send("Survey API is running");
});

// === Start Server ===
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
});
