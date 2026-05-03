const express = require("express");
const router = express.Router();
const cors = require("cors");
const nodemailer = require("nodemailer");
const path = require("path");

// server used to send send emails
const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));
app.use("/", router);
app.listen(5000, () => console.log("Server Running on http://localhost:5000"));

// In-memory storage for contact messages (for demo/testing)
let contactMessages = [];

// Setup email transporter if credentials are provided
let contactEmail = null;
if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
  contactEmail = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    },
  });

  contactEmail.verify((error) => {
    if (error) {
      console.log("Email Service Error:", error.message);
    } else {
      console.log("✓ Email Service Ready to Send");
    }
  });
} else {
  console.log("⚠ Email credentials not configured. Messages will be logged locally.");
}

router.post("/contact", (req, res) => {
  const name = req.body.firstName + " " + req.body.lastName;
  const email = req.body.email;
  const message = req.body.message;
  const phone = req.body.phone || "Not provided";

  console.log("📧 Contact form submission received:");
  console.log({ name, email, phone, message });

  // Store message in memory
  const contactData = {
    name,
    email,
    phone,
    message,
    timestamp: new Date().toISOString()
  };
  contactMessages.push(contactData);

  const mail = {
    from: email,
    to: process.env.EMAIL_USER || "noreply@portfolio.local",
    subject: "Contact Form Submission - Portfolio",
    html: `<p><strong>Name:</strong> ${name}</p>
           <p><strong>Email:</strong> ${email}</p>
           <p><strong>Phone:</strong> ${phone}</p>
           <p><strong>Message:</strong> ${message}</p>`,
  };

  // If email is configured, send it; otherwise just log
  if (contactEmail) {
    console.log("📤 Attempting to send email...");
    contactEmail.sendMail(mail, (error) => {
      if (error) {
        console.log("❌ Email send error:", error.message);
        res.json({ code: 200, status: "Message Received (Email failed but logged)" });
      } else {
        console.log("✅ Email sent successfully to:", process.env.EMAIL_USER);
        res.json({ code: 200, status: "Message Sent" });
      }
    });
  } else {
    console.log("⚠️ Email not configured, message stored locally");
    console.log(contactData);
    res.json({ code: 200, status: "Message Received" });
  }
});
