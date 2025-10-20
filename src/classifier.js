const axios = require('axios');
const dotenv = require('dotenv');
dotenv.config();

async function classifyEmail(emailText) {
  if (process.env.LLM_API_URL && process.env.LLM_API_KEY) {
    try {
      const res = await axios.post(process.env.LLM_API_URL, {
        prompt: `Classify into one of: Interested, Meeting Booked, Not Interested, Spam, Out of Office\n\nEmail:\n${emailText}`
      }, {
        headers: { Authorization: `Bearer ${process.env.LLM_API_KEY}` }
      });
      const category = (res.data.category || res.data).toString();
      return category;
    } catch (err) {
      console.error('LLM classify error, falling back to local classifier', err.message);
    }
  }

  const t = (emailText || '').toLowerCase();
  if (t.includes('spam') || t.includes('unsubscribe') || t.includes('win money')) return 'Spam';
  if (t.includes('out of office') || t.includes('on leave') || t.includes('vacation')) return 'Out of Office';
  if (t.includes('interested') || t.includes('interested in') || t.includes('keen')) return 'Interested';
  if (t.includes('booked') || t.includes('schedule') || t.includes('confirm') || t.includes('book a meeting') || t.includes('call me')) return 'Meeting Booked';
  if (t.includes('not interested') || t.includes('no thanks') || t.includes('regret')) return 'Not Interested';

  return 'Uncategorized';
}

module.exports = { classifyEmail };
