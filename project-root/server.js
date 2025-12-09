const express = require('express');
const path = require('path');
const nodemailer = require('nodemailer');

const app = express();
const PORT = process.env.PORT || 3001;

// 1) Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// 2) Nodemailer transporter (uses env vars on Render)
const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 465,
  secure: true,
  auth: {
    user: process.env.MAIL_USER, // e.g. your Gmail
    pass: process.env.MAIL_PASS  // Gmail app password
  }
});

// 3) Contact endpoint
app.post('/api/contact', async (req, res) => {
  const { name, email, message } = req.body || {};

  if (!name || !email || !message) {
    return res.status(400).json({ ok: false, error: 'Missing fields' });
  }

  try {
    await transporter.sendMail({
      from: `"${name}" <${email}>`,
      to: process.env.MAIL_USER, // receive on same email
      subject: `Portfolio message from ${name}`,
      text: `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`
    });

    return res.json({ ok: true, message: 'Message sent — thank you!' });
  } catch (err) {
    console.error('Email error:', err);
    return res.status(500).json({ ok: false, error: 'Failed to send email.' });
  }
});

// 4) Fallback to index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 5) Start server
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
