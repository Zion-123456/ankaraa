import { putMetrics, getMetricsBySession, getAllMetrics } from '@/lib/storage/indexeddb';

let currentSessionId: string | null = null;
let sessionStartTime: number | null = null;
let captureToPublishStart: number | null = null;
let aiEditsPerProduct: Record<string, number> = {};
let duplicateDetectionsCount = 0;
let voiceUsed = false;
let lastVoiceVsTyping: 'voice' | 'typing' = 'typing';
let processingStartTime: number | null = null;
let publishedCount = 0;
let dropOffStep: string | undefined;

function generateId(): string {
  return `session-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

export async function startSession(sellerId: string): Promise<string> {
  currentSessionId = generateId();
  sessionStartTime = Date.now();
  aiEditsPerProduct = {};
  duplicateDetectionsCount = 0;
  voiceUsed = false;
  lastVoiceVsTyping = 'typing';
  processingStartTime = null;
  publishedCount = 0;
  dropOffStep = undefined;

  await putMetrics({
    id: currentSessionId,
    sessionId: currentSessionId,
    sellerId,
    startedAt: sessionStartTime,
    aiEditsPerProduct: [],
    duplicateDetections: 0,
    voiceUsed: false,
    voiceVsTyping: 'typing',
    processingTimeMs: 0,
    publishedCount: 0,
    createdAt: Date.now(),
  });

  return currentSessionId;
}

export async function endSession(): Promise<void> {
  if (!currentSessionId || !sessionStartTime) return;

  const metrics = await getMetricsBySession(currentSessionId);
  if (!metrics) return;

  const completedAt = Date.now();
  const aiEdits = Object.values(aiEditsPerProduct);
  const totalAiEdits = aiEdits.reduce((sum, count) => sum + count, 0);

  await putMetrics({
    ...metrics,
    completedAt,
    captureToPublishMs: captureToPublishStart ? completedAt - captureToPublishStart : undefined,
    aiEditsPerProduct: aiEdits,
    duplicateDetections: duplicateDetectionsCount,
    voiceUsed,
    voiceVsTyping: lastVoiceVsTyping,
    processingTimeMs: processingStartTime ? completedAt - processingStartTime : 0,
    publishedCount,
    dropOffStep,
    createdAt: metrics.createdAt,
  });

  currentSessionId = null;
  sessionStartTime = null;
  captureToPublishStart = null;
  aiEditsPerProduct = {};
  duplicateDetectionsCount = 0;
  voiceUsed = false;
  lastVoiceVsTyping = 'typing';
  processingStartTime = null;
  publishedCount = 0;
  dropOffStep = undefined;
}

export function recordEdit(productId: string): void {
  if (!currentSessionId) return;
  aiEditsPerProduct[productId] = (aiEditsPerProduct[productId] || 0) + 1;
}

export function recordDuplicate(): void {
  if (!currentSessionId) return;
  duplicateDetectionsCount++;
}

export function recordVoiceUsed(): void {
  if (!currentSessionId) return;
  voiceUsed = true;
  lastVoiceVsTyping = 'voice';
}

export function recordDropOff(step: string): void {
  if (!currentSessionId) return;
  dropOffStep = step;
}

export function recordPublish(count: number): void {
  if (!currentSessionId) return;
  publishedCount += count;
}

export function setCaptureToPublishStart(): void {
  captureToPublishStart = Date.now();
}

export function setProcessingStart(): void {
  processingStartTime = Date.now();
}

export function setVoiceVsTyping(mode: 'voice' | 'typing'): void {
  if (!currentSessionId) return;
  lastVoiceVsTyping = mode;
}

export async function getMetrics() {
  if (!currentSessionId) return null;
  return getMetricsBySession(currentSessionId);
}

export async function getAllSessionMetrics() {
  return getAllMetrics();
}