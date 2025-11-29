# Performance Testing Script

## Quick Start Guide

### 1. Baseline Test (Before Optimization)

**Open React DevTools Profiler**:
```bash
npm run dev
# Open http://localhost:5173 in Chrome
# Open DevTools (F12) → Profiler tab
```

**Test Procedure**:
1. Click **Record** ⚫ in Profiler
2. Navigate to Brainstorming → Start new chat
3. Send message: "Explain React hooks in detail with examples"
4. Wait for full AI response to complete
5. Click **Stop** ⏹

**Record these metrics**:
- [ ] Number of `StreamingText` renders: _________ (expected: 400-600)
- [ ] Number of `MessageBubble` renders: _________ (expected: 400-600)
- [ ] Total render duration: _________ ms (expected: 2000-8000ms)
- [ ] Number of commits: _________ (expected: 400-600)
- [ ] Average commit duration: _________ ms (expected: 5-15ms)

**Screenshot**: Save as `baseline-profiler.png`

---

### 2. Chrome Performance Test (Before)

**Open Chrome Performance Tab**:
```bash
# DevTools → Performance tab
```

**Test Procedure**:
1. Click **Record** ⚫
2. Send same message: "Explain React hooks in detail with examples"
3. Wait for completion
4. Click **Stop** ⏹

**Record these metrics**:
- [ ] Total main thread time: _________ ms
- [ ] Number of long tasks (>50ms): _________ (expected: 10-20)
- [ ] Frame rate (FPS): _________ (expected: 20-40 fps during streaming)
- [ ] Frame drops: _________ (red bars in timeline)
- [ ] Scripting time: _________ ms (yellow in summary)

**Look for**:
- Long yellow/red bars during streaming
- Staircase pattern in frames (indicates frame drops)

**Screenshot**: Save as `baseline-performance.png`

---

### 3. Apply Optimizations

**Step 3.1: Replace useStreamingResponse**
```bash
# Backup current file
cp src/hooks/chat/useStreamingResponse.ts src/hooks/chat/useStreamingResponse.backup.ts

# Copy optimized version
cp src/hooks/chat/useStreamingResponse.optimized.ts src/hooks/chat/useStreamingResponse.ts
```

**Step 3.2: Replace StreamingText**
```bash
# Backup
cp src/components/brainstorming/chat/StreamingText.tsx src/components/brainstorming/chat/StreamingText.backup.tsx

# Copy optimized version
cp src/components/brainstorming/chat/StreamingText.optimized.tsx src/components/brainstorming/chat/StreamingText.tsx
```

**Step 3.3: Replace MessageList**
```bash
# Backup
cp src/components/brainstorming/chat/MessageList.tsx src/components/brainstorming/chat/MessageList.backup.tsx

# Copy optimized version
cp src/components/brainstorming/chat/MessageList.optimized.tsx src/components/brainstorming/chat/MessageList.tsx
```

**Step 3.4: Restart dev server**
```bash
# Stop current server (Ctrl+C)
npm run dev
```

---

### 4. Optimized Test (After RAF + Instant Scroll)

**React DevTools Profiler Test**:
1. Click **Record** ⚫
2. Send **same message** (for consistency)
3. Wait for completion
4. Click **Stop** ⏹

**Record these metrics**:
- [ ] Number of `StreamingText` renders: _________ (expected: 50-80)
- [ ] Number of `MessageBubble` renders: _________ (expected: 50-80)
- [ ] Total render duration: _________ ms (expected: 300-800ms)
- [ ] Number of commits: _________ (expected: 50-80)
- [ ] Average commit duration: _________ ms (expected: 5-10ms)

**Screenshot**: Save as `optimized-profiler.png`

**Chrome Performance Test**:
1. Click **Record** ⚫
2. Send same message
3. Wait for completion
4. Click **Stop** ⏹

**Record these metrics**:
- [ ] Total main thread time: _________ ms
- [ ] Number of long tasks (>50ms): _________ (expected: 0-2)
- [ ] Frame rate (FPS): _________ (expected: 55-60 fps)
- [ ] Frame drops: _________ (expected: 0-2)
- [ ] Scripting time: _________ ms

**Screenshot**: Save as `optimized-performance.png`

---

### 5. Calculate Improvements

**Render Count Reduction**:
```
Improvement = ((Before - After) / Before) × 100%
            = ((500 - 60) / 500) × 100%
            = 88% reduction
```

**Main Thread Time Reduction**:
```
Improvement = ((Before - After) / Before) × 100%
            = ((5000ms - 500ms) / 5000ms) × 100%
            = 90% reduction
```

**Fill in your actual numbers**:
- [ ] Render reduction: _________ %
- [ ] Main thread time reduction: _________ %
- [ ] Long task reduction: _________ %
- [ ] FPS improvement: Before _____ fps → After _____ fps

---

### 6. Visual Comparison Test

**Test smooth streaming perception**:
1. Send a long message (e.g., "Write a detailed tutorial on Python decorators with 5 examples")
2. **Watch for**:
   - ✅ Text appears smoothly without stutter
   - ✅ No scroll jumping or jank
   - ✅ Cursor blinks consistently
   - ✅ No UI freezing

**Before optimization** (expected issues):
- ⚠️ Occasional text stuttering
- ⚠️ Scroll jumps
- ⚠️ Brief UI freezes on long responses

**After optimization** (expected behavior):
- ✅ Buttery smooth streaming
- ✅ Consistent scroll
- ✅ No freezing

---

### 7. Mobile Testing

**Test on mobile device** (or Chrome DevTools mobile emulation):

**Setup**:
1. Open DevTools → Toggle device toolbar (Ctrl+Shift+M)
2. Select "iPhone 12 Pro" or similar
3. Throttle CPU: 4x slowdown (to simulate lower-end device)

**Test Procedure**:
1. Send message with long response
2. Observe streaming on throttled device

**Before optimization** (expected):
- ⚠️ Noticeable lag and stutter
- ⚠️ Frame drops
- ⚠️ UI becomes unresponsive

**After optimization** (expected):
- ✅ Smooth even on throttled CPU
- ✅ Minimal frame drops
- ✅ UI stays responsive

---

### 8. Edge Case Testing

**Test 8.1: Rapid Messages**
1. Send 3-5 messages quickly back-to-back
2. Verify no UI freezing or crash

**Test 8.2: Very Long Response**
1. Send: "Write a 5000-word essay on climate change"
2. Verify streaming stays smooth throughout
3. Check no memory leaks (Profiler → Memory tab)

**Test 8.3: Abort Mid-Stream**
1. Send long message
2. Click "Stop" button mid-response
3. Verify clean abort (no errors in console)
4. Send another message immediately
5. Verify new stream works correctly

**Test 8.4: Network Throttling**
1. DevTools → Network tab → Throttle to "Slow 3G"
2. Send message
3. Verify streaming still works (slower, but smooth)

---

### 9. Automated Performance Test (Optional)

**Create a test file**: `src/hooks/chat/__tests__/useStreamingResponse.perf.test.ts`

```typescript
import { renderHook } from '@testing-library/react';
import { useStreamingResponse } from '../useStreamingResponse';

describe('useStreamingResponse performance', () => {
  it('should complete streaming within performance budget', async () => {
    const { result } = renderHook(() => useStreamingResponse());

    const startTime = performance.now();

    await result.current.streamCompletion([
      { role: 'user', content: 'Test message' }
    ]);

    const duration = performance.now() - startTime;

    // Should complete streaming in reasonable time
    expect(duration).toBeLessThan(10000); // 10 seconds max
  });

  it('should throttle state updates with RAF', async () => {
    let renderCount = 0;

    const { result, rerender } = renderHook(() => {
      renderCount++;
      return useStreamingResponse();
    });

    await result.current.streamCompletion([
      { role: 'user', content: 'Generate a long response' }
    ]);

    // With RAF throttling, should have significantly fewer renders
    expect(renderCount).toBeLessThan(100); // Much less than 500+
  });
});
```

**Run tests**:
```bash
npm test -- useStreamingResponse.perf.test.ts
```

---

## Results Template

### Before Optimization

| Metric | Value | Notes |
|--------|-------|-------|
| StreamingText renders | _____ | |
| Total render duration | _____ ms | |
| Main thread time | _____ ms | |
| Long tasks (>50ms) | _____ | |
| Average FPS | _____ | |
| Frame drops | _____ | |

### After Optimization

| Metric | Value | Improvement | Notes |
|--------|-------|-------------|-------|
| StreamingText renders | _____ | _____ % | |
| Total render duration | _____ ms | _____ % | |
| Main thread time | _____ ms | _____ % | |
| Long tasks (>50ms) | _____ | _____ % | |
| Average FPS | _____ | +_____ fps | |
| Frame drops | _____ | _____ % | |

### Visual Quality Assessment

- [ ] Streaming appears smooth to human eye
- [ ] No noticeable stutter or jank
- [ ] Scroll behavior is fluid
- [ ] UI stays responsive during streaming
- [ ] Works well on mobile/throttled devices

---

## Rollback Instructions

**If optimizations cause issues**, rollback:

```bash
# Restore original files
cp src/hooks/chat/useStreamingResponse.backup.ts src/hooks/chat/useStreamingResponse.ts
cp src/components/brainstorming/chat/StreamingText.backup.tsx src/components/brainstorming/chat/StreamingText.tsx
cp src/components/brainstorming/chat/MessageList.backup.tsx src/components/brainstorming/chat/MessageList.tsx

# Restart dev server
npm run dev
```

---

## Success Criteria

**Minimum acceptable improvements**:
- ✅ Render count reduced by **at least 70%**
- ✅ Long tasks (>50ms) reduced to **<5**
- ✅ FPS during streaming **>50 fps**
- ✅ No visual stutter or jank
- ✅ No console errors

**Ideal results**:
- ✅ Render count reduced by **85-95%**
- ✅ Long tasks (>50ms) reduced to **0-2**
- ✅ FPS during streaming **58-60 fps**
- ✅ Smooth as butter experience
- ✅ Works great on mobile

---

## Troubleshooting

**If RAF optimization doesn't work**:
1. Check console for errors
2. Verify `rafIdRef` is properly cleaned up
3. Ensure `pendingContentRef` is being used correctly
4. Check browser compatibility (RAF supported in all modern browsers)

**If instant scroll feels jarring**:
1. Try hybrid approach: instant scroll every 100ms, smooth scroll on final message
2. Adjust threshold: `scrollHeight - scrollTop - clientHeight < 100`

**If text appears jumpy with aggressive memo**:
1. Increase threshold from 10 to 20 or 30 chars
2. Or remove custom memo and rely only on RAF throttling

---

## Next Steps

1. [ ] Complete baseline tests
2. [ ] Apply optimizations
3. [ ] Run optimized tests
4. [ ] Calculate improvements
5. [ ] Visual quality check
6. [ ] Mobile testing
7. [ ] Edge case testing
8. [ ] Document results
9. [ ] Deploy to production (if satisfied)
10. [ ] Monitor production metrics

Good luck! 🚀
