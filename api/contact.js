const nodemailer = require('nodemailer');
const fs = require('fs').promises;
const path = require('path');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ code: 405, status: 'Method Not Allowed' });
  }

  try {
    const { firstName, lastName, email, message, phone } = req.body || {};
    if (!email || !message) {
      return res.status(400).json({ code: 400, status: 'Missing required fields' });
    }

    const name = `${firstName || ''} ${lastName || ''}`.trim();
    const contactData = {
      name,
      email,
      phone: phone || 'Not provided',
      message,
      timestamp: new Date().toISOString(),
    };

    // Append to messages.json as backup
    const messagesPath = path.join(process.cwd(), 'messages.json');
    let messages = [];
    try {
      const existing = await fs.readFile(messagesPath, 'utf8');
      messages = JSON.parse(existing);
    } catch (e) {
      messages = [];
    }
    messages.push(contactData);
    await fs.writeFile(messagesPath, JSON.stringify(messages, null, 2));

    // If email creds are set, attempt to send
    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS,
        },
      });

      const mail = {
        from: email,
        to: process.env.EMAIL_USER,
        subject: 'Contact Form Submission - Portfolio',
        html: `<p><strong>Name:</strong> ${name}</p>
               <p><strong>Email:</strong> ${email}</p>
               <p><strong>Phone:</strong> ${contactData.phone}</p>
               <p><strong>Message:</strong> ${message}</p>`,
      };

      try {
        await transporter.sendMail(mail);
        console.log('✅ Email sent to', process.env.EMAIL_USER);
        return res.status(200).json({ code: 200, status: 'Message Sent' });
      } catch (err) {
        console.error('❌ Email send error', err && err.message ? err.message : err);
        return res.status(200).json({ code: 200, status: 'Message Received (email failed)' });
      }
    }

    // No email configured
    return res.status(200).json({ code: 200, status: 'Message Received' });
  } catch (err) {
    console.error('Contact handler error:', err);
    return res.status(500).json({ code: 500, status: 'Server Error' });
  }
};
