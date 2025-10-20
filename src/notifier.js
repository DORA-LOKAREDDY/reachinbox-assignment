const axios = require('axios');
const dotenv = require('dotenv');
dotenv.config();

const SLACK_URL = process.env.SLACK_WEBHOOK_URL;
const WEBHOOK_SITE_URL = process.env.WEBHOOK_SITE_URL;

async function notifyInterested(emailDoc) {
  try {
    if (SLACK_URL) {
      const slackPayload = {
        text: `*Interested lead* - ${emailDoc.subject}\nFrom: ${emailDoc.from}\nAccount: ${emailDoc.accountId}`
      };
      await axios.post(SLACK_URL, slackPayload);
    }
  } catch (err) {
    console.error('Slack notify failed', err.message);
  }

  try {
    if (WEBHOOK_SITE_URL) {
      await axios.post(WEBHOOK_SITE_URL, { event: 'InterestedLead', email: emailDoc });
    }
  } catch (err) {
    console.error('Webhook notify failed', err.message);
  }
}

module.exports = { notifyInterested };
