# AI Parsing Performance Fix - Doctor Panel

## Problem Identified
The AI parsing in the doctor panel was taking too long (10+ seconds) due to:

1. **Network Timeout**: Groq API requests were timing out with `ECONNRESET` and `Connect Timeout Error`
2. **No Timeout Handling**: The fetch request had no timeout limit, waiting the full 10 seconds before failing
3. **Slow Fallback**: After timeout, it would fall back to regex parsing, but only after the delay

## Error Messages Observed
```
Error parsing with Groq: TypeError: fetch failed
Error: read ECONNRESET
Error: Connect Timeout Error (attempted addresses: 104.18.38.236:443, timeout: 10000ms)
POST /api/parse-prescription 200 in 10.8s
```

## Solution Implemented

### Changes Made to `src/app/api/parse-prescription/route.ts`

**Added 5-second timeout with AbortController:**
- Wraps the Groq API fetch request with an AbortController
- Sets a 5-second timeout (half the original 10 seconds)
- Automatically aborts the request if it exceeds the timeout
- Falls back to regex parsing immediately on timeout

**Improved error handling:**
- Distinguishes between timeout errors and other network errors
- Logs timeout warnings separately for debugging
- Clears timeout properly in all code paths

## Benefits

✅ **Faster Fallback**: If Groq API is unavailable, falls back to regex parsing in 5 seconds instead of 10 seconds

✅ **Better UX**: Users see results faster, even if AI parsing fails

✅ **Graceful Degradation**: Regex parser works perfectly fine for most prescription formats

✅ **Reduced Server Load**: Shorter timeout means less resource consumption

## How It Works

1. User types prescription in doctor panel (e.g., "Arnica 200 2dr 4 pills TDS for 7 days")
2. System attempts AI parsing with 5-second timeout
3. If Groq API responds within 5 seconds → Uses AI parsing result
4. If Groq API times out → Falls back to regex parsing (instant)
5. Regex parser handles most common prescription formats accurately

## Testing

To test the fix:
1. Open Doctor Panel
2. Enable AI Parsing (if Groq API key is configured)
3. Type a prescription: "Ars alb 1M 1/2oz liquid 6-6-6 for 4 weeks"
4. Should parse quickly (either via AI or regex fallback)
5. Check browser console for parsing method used

## Notes

- The regex parser is quite capable and handles most homeopathic prescriptions
- AI parsing is optional and provides enhanced parsing for complex cases
- If Groq API is unavailable or slow, the system gracefully falls back to regex
- No user-facing changes - parsing happens transparently in the background
