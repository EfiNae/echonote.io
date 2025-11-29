# API Configuration Guide

This document explains how to configure the required API keys for EchoNote's production environment.

## Required API Keys

### 1. OpenAI API Key (Required for 4 Edge Functions)

**Used by:**
- `chat-completion` - AI chat with context
- `transcribe-audio` - Audio transcription (small files)
- `process-audio` - Audio processing (large files)
- `generate-meta-summary` - Combine note summaries

**Setup Instructions:**

1. Get your API key from [OpenAI Platform](https://platform.openai.com/api-keys)
2. Set the secret in Supabase:

```bash
# Option 1: Using Supabase CLI
supabase secrets set OPENAI_API_KEY=sk-proj-...

# Option 2: Via Supabase Dashboard
# Navigate to: Project Settings > Edge Functions > Environment Variables
# Add: OPENAI_API_KEY = sk-proj-...
```

**Expected Format:** `sk-proj-...` (starts with `sk-proj-` or `sk-`)

**Model Usage:**
- Current: **GPT-5-nano** (updated January 2025)
- Previous: GPT-4o-mini (67% cheaper than previous model)

**Cost Estimation:**
- Audio transcription: ~$0.006 per minute (Whisper API)
- Text generation (GPT-5-nano): ~$0.05 per 1M input tokens, ~$0.40 per 1M output tokens
- Cached inputs: ~$0.005 per 1M tokens (90% discount)

---

### 2. CloudConvert API Key (Required for 3 Edge Functions)

**Used by:**
- `convert-audio` - Audio format conversion
- `check-job-status` - Conversion job status polling
- `check-cloudconvert-key` - API key validation

**Setup Instructions:**

1. Create account at [CloudConvert](https://cloudconvert.com/)
2. Generate API key from [Dashboard](https://cloudconvert.com/dashboard/api/v2/keys)
3. Set the secret in Supabase:

```bash
# Option 1: Using Supabase CLI
supabase secrets set CLOUDCONVERT_API_KEY=eyJ...

# Option 2: Via Supabase Dashboard
# Navigate to: Project Settings > Edge Functions > Environment Variables
# Add: CLOUDCONVERT_API_KEY = eyJ...
```

**Expected Format:** JWT token starting with `eyJ`

**Validation:** The `check-cloudconvert-key` edge function validates the key format:
```typescript
if (!apiKey || !apiKey.startsWith('eyJ')) {
  throw new Error('Invalid CloudConvert API key format');
}
```

**Cost Estimation:**
- Free tier: 25 conversions/day
- Paid: Starting at $9/month for 500 conversions
- Audio conversions typically cost 1-2 credits each

---

## Verification

After setting both API keys, verify they're configured correctly:

### Test OpenAI API

```bash
# Test transcribe-audio function
curl -X POST https://fgvfujnslsevyoackuci.supabase.co/functions/v1/transcribe-audio \
  -H "Authorization: Bearer YOUR_SUPABASE_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{"audioData": "base64_audio_data", "fileName": "test.mp3"}'
```

### Test CloudConvert API

```bash
# Test check-cloudconvert-key function
curl -X POST https://fgvfujnslsevyoackuci.supabase.co/functions/v1/check-cloudconvert-key \
  -H "Authorization: Bearer YOUR_SUPABASE_ANON_KEY" \
  -H "Content-Type: application/json"
```

---

## Troubleshooting

### OpenAI API Issues

**Error: "Invalid API key"**
- Verify key starts with `sk-proj-` or `sk-`
- Check key hasn't expired
- Ensure billing is set up on OpenAI account

**Error: "Rate limit exceeded"**
- OpenAI has rate limits per tier
- Upgrade to higher tier or implement request queuing

### CloudConvert API Issues

**Error: "Invalid CloudConvert API key format"**
- Ensure key is JWT format (starts with `eyJ`)
- Get fresh key from CloudConvert dashboard

**Error: "Conversion failed"**
- Check conversion credit balance
- Verify file format is supported
- Check file size limits

---

## Security Best Practices

1. **Never commit API keys** to version control
2. **Rotate keys regularly** (quarterly recommended)
3. **Use separate keys** for development and production
4. **Monitor usage** to detect anomalies
5. **Set up billing alerts** on both platforms

---

## Environment Variable Reference

All edge functions have access to these automatically:

| Variable | Source | Required By |
|----------|--------|-------------|
| `OPENAI_API_KEY` | Manual setup | chat-completion, transcribe-audio, process-audio, generate-meta-summary |
| `CLOUDCONVERT_API_KEY` | Manual setup | convert-audio, check-job-status, check-cloudconvert-key |
| `SUPABASE_URL` | Auto-configured | All functions |
| `SUPABASE_ANON_KEY` | Auto-configured | All functions |
| `SUPABASE_SERVICE_ROLE_KEY` | Auto-configured | convert-audio (storage access) |

---

## Next Steps

After configuring API keys:

1. ✅ Test both APIs with sample requests
2. ✅ Monitor usage dashboards (OpenAI Platform, CloudConvert Dashboard)
3. ✅ Set up billing alerts
4. ✅ Document key rotation schedule
5. ✅ Run production smoke tests

---

## Cost Monitoring

### OpenAI
- Dashboard: https://platform.openai.com/usage
- Set usage limits: Organization Settings > Billing > Usage limits

### CloudConvert
- Dashboard: https://cloudconvert.com/dashboard
- View conversion credits: Dashboard > Subscription

---

## ✅ Migration to GPT-5-nano Complete (January 2025)

All edge functions have been migrated to GPT-5-nano:

1. ✅ **chat-completion** - Now using `gpt-5-nano`
2. ✅ **transcribe-audio** - Now using `gpt-5-nano`
3. ✅ **process-audio** - Now using `gpt-5-nano`
4. ✅ **generate-meta-summary** - Now using `gpt-5-nano`

**Cost Savings:**
- **67% cheaper** input tokens vs GPT-4o-mini
- **33% cheaper** output tokens vs GPT-4o-mini
- **90% discount** on cached/repeated prompts

**Expected Monthly Savings:** $30-100 depending on usage
