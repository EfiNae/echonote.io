# Security Configuration Checklist

This document outlines security configurations that require manual setup in the Supabase dashboard before production deployment.

## ✅ Completed Automatically

- [x] JWT verification enabled for all 7 edge functions
- [x] Function search_path protection added (3 functions)
- [x] RLS policies optimized (46 policies)
- [x] Foreign key indexes added (10 indexes)
- [x] Storage file size limits configured (60MB)

---

## ⚠️ Requires Manual Action

### 1. Security Definer View Issue (CRITICAL)

**Status:** ⚠️ Requires Review

**Issue:** The `public_shared_notes_view` view is defined with `SECURITY DEFINER` property.

**Risk:** This enforces the creator's RLS policies instead of the viewer's, which could lead to privilege escalation.

**Location:** Database view `public.public_shared_notes_view`

**Action Required:**

1. Review the view definition in Supabase SQL Editor:
```sql
SELECT * FROM pg_views
WHERE schemaname = 'public'
AND viewname = 'public_shared_notes_view';
```

2. Determine if SECURITY DEFINER is necessary:
   - **If YES:** Document the security implications
   - **If NO:** Recreate the view without SECURITY DEFINER

3. To fix (if SECURITY DEFINER not needed):
```sql
DROP VIEW IF EXISTS public.public_shared_notes_view;
CREATE VIEW public.public_shared_notes_view AS
  -- Your view definition here
  -- WITHOUT "SECURITY DEFINER" clause
```

**Reference:** https://supabase.com/docs/guides/database/database-linter?lint=0010_security_definer_view

---

### 2. Password Protection (RECOMMENDED)

**Status:** ⚠️ Disabled

**Issue:** Leaked password protection is currently disabled. Users can use compromised passwords from data breaches.

**Risk:** Accounts may be created with passwords from HaveIBeenPwned database.

**Action Required:**

1. Navigate to Supabase Dashboard
2. Go to: **Authentication → Policies → Password Protection**
3. Enable **"Check for leaked passwords"**
4. Configure password requirements:
   - Minimum length: 8 characters (recommended: 10+)
   - Require uppercase: Yes
   - Require lowercase: Yes
   - Require numbers: Yes
   - Require special characters: Recommended

**Impact:**
- ✅ Prevents use of compromised passwords
- ✅ Improves overall account security
- ⚠️ May require existing users to update weak passwords

**Reference:** https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection

---

### 3. Environment Secrets Configuration (REQUIRED)

**Status:** ⚠️ Not Configured

**Required Secrets:**
- `OPENAI_API_KEY` - For AI features (4 edge functions)
- `CLOUDCONVERT_API_KEY` - For audio conversion (3 edge functions)

**Action Required:**

See **[API_SETUP.md](./API_SETUP.md)** for detailed configuration instructions.

Quick setup:
```bash
supabase secrets set OPENAI_API_KEY=sk-proj-...
supabase secrets set CLOUDCONVERT_API_KEY=eyJ...
```

---

## 📊 Additional Security Recommendations

### 4. Rate Limiting

**Status:** ⏳ Recommended

Consider implementing rate limiting for:
- Audio transcription endpoints (expensive API calls)
- Chat completion endpoints (OpenAI costs)
- File upload endpoints (storage costs)

**Options:**
- Supabase Edge Function rate limiting
- Application-level throttling
- User quota system (already in `usage_stats` table)

---

### 5. CORS Configuration

**Status:** ✅ Configured in Edge Functions

All edge functions include CORS headers:
```typescript
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
```

**Production Recommendation:**
- Replace `*` with specific allowed origins
- Example: `'Access-Control-Allow-Origin': 'https://echonote.io'`

---

### 6. Row Level Security (RLS) Policies

**Status:** ✅ Enabled on All Tables

All 14 tables have RLS enabled with optimized policies:
- `profiles` - Users can only access their own profile
- `notes` - Users can only access their own notes + shared notes
- `note_groups` - User-scoped access
- `brainstorming_chats` - User-scoped access
- `brainstorming_chat_messages` - Access via chat ownership
- `brainstorming_projects` - User-scoped access
- `chat_attached_notes` - User-scoped access
- `chat_attached_meta_summaries` - User-scoped access
- `meta_summaries` - User-scoped access
- `shared_notes` - Public read + owner manage
- `notes_to_groups` - Access via note ownership
- `usage_stats` - User-scoped access
- `temp_recordings` - User-scoped access
- `system_prompts` - Read-only for authenticated users

---

### 7. Storage Security

**Status:** ✅ Configured

**Current Settings:**
- File size limit: 60MB
- JWT verification required for edge functions
- User-scoped RLS policies

**Recommendations:**
- Implement virus scanning for uploaded files
- Add file type validation beyond MIME type
- Consider CDN with signed URLs for production

---

### 8. Audit Logging

**Status:** ⏳ Recommended for Production

Consider enabling audit logs for:
- Failed login attempts
- API key usage
- Large file uploads
- Unusual query patterns

**Supabase Tools:**
- Database > Roles > Enable logging
- Logs Explorer in dashboard

---

## 🔒 Production Deployment Checklist

Before going live, ensure:

- [ ] Security definer view reviewed and fixed
- [ ] Password protection enabled
- [ ] API keys configured (OpenAI, CloudConvert)
- [ ] CORS origins restricted to production domains
- [ ] Rate limiting implemented
- [ ] Billing alerts configured (OpenAI, CloudConvert, Supabase)
- [ ] Backup strategy in place
- [ ] Incident response plan documented
- [ ] Security contact information updated
- [ ] Terms of Service and Privacy Policy published

---

## 📚 Security Resources

- [Supabase Security Best Practices](https://supabase.com/docs/guides/platform/going-into-prod#security)
- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [PostgreSQL Security](https://www.postgresql.org/docs/current/user-manag.html)
- [JWT Best Practices](https://tools.ietf.org/html/rfc8725)

---

## 🚨 Incident Response

If security issue detected:

1. **Immediate:** Rotate all API keys
2. **Immediate:** Review recent logs for suspicious activity
3. **Within 1 hour:** Assess impact and affected users
4. **Within 24 hours:** Notify affected users if data breach
5. **Within 1 week:** Post-mortem and preventive measures

---

## Contact

For security issues, contact:
- **Email:** [Your security email]
- **Supabase Support:** support@supabase.io
- **Emergency:** [Your emergency contact]

---

Last Updated: 2025-01-24
