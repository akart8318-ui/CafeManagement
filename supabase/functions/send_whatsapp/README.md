# Supabase Edge Function: `send_whatsapp`

This Edge Function sends personalized WhatsApp messages to customers via the Twilio WhatsApp API and automatically logs the result in the `offers` table.

## Secrets Required
To configure secrets in your Supabase project:

```bash
supabase secrets set TWILIO_SID=your_twilio_account_sid
supabase secrets set TWILIO_TOKEN=your_twilio_auth_token
supabase secrets set TWILIO_FROM=+14155238886
```

> **Note**: For Twilio WhatsApp Sandbox, `TWILIO_FROM` is typically `+14155238886` (or your registered Twilio WhatsApp sender number).

## Deploying
```bash
supabase functions deploy send_whatsapp
```

## Request Format
**POST** `/functions/v1/send_whatsapp`

```json
{
  "customer_id": "c0000000-0000-0000-0000-000000000009",
  "template_name": "comeback_21",
  "variables": {
    "name": "Jack",
    "favourite_item": "Oat Milk Cappuccino",
    "code": "COMEBACK-9X2L",
    "expiry": "14 Nov",
    "cafe": "Artisan Roast & Co"
  }
}
```

## Response Format
```json
{
  "success": true,
  "messageId": "SMxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
  "recipient": {
    "customer_id": "c0000000-0000-0000-0000-000000000009",
    "name": "Jack Johnson",
    "phone": "whatsapp:+447700900009"
  },
  "offer": {
    "id": "off_...",
    "cafe_id": "...",
    "customer_id": "...",
    "type": "comeback_21",
    "message": "...",
    "sent_at": "..."
  },
  "code": "COMEBACK-9X2L",
  "simulated": false
}
```
