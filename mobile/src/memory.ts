// Standalone bounded conversational memory & follow-up pronoun resolver.
// Enables multi-turn English, Hindi, and Hinglish follow-ups (e.g. "move it to the desk", "usko bag mein daal do")
// without requiring cloud memory storage.

export type MemoryTurn = {
  role: 'user' | 'assistant';
  text: string;
  itemId?: string;
  itemName?: string;
  location?: string;
  timestamp: number;
};

export type ConversationMemory = {
  turns: MemoryTurn[];
  lastItemId?: string;
  lastItemName?: string;
  lastLocation?: string;
  maxTurns: number;
};

const PRONOUN_RX = /\b(?:it|that|this one|them|usko|use|isko|ise|wahi|उसे|उसको|इसे|इसको)\b/i;

export function createMemory(maxTurns = 12): ConversationMemory {
  return { turns: [], maxTurns: Math.max(2, maxTurns) };
}

export function appendTurn(memory: ConversationMemory, turn: MemoryTurn): ConversationMemory {
  const nextTurns = [...memory.turns, turn].slice(-memory.maxTurns);
  return {
    turns: nextTurns,
    lastItemId: turn.itemId ?? memory.lastItemId,
    lastItemName: turn.itemName ?? memory.lastItemName,
    lastLocation: turn.location ?? memory.lastLocation,
    maxTurns: memory.maxTurns,
  };
}

export function resolveFollowUp(
  memory: ConversationMemory,
  query: string,
): { resolvedQuery: string; referencedItemId?: string; referencedItemName?: string; usedContext: boolean } {
  if (!memory.lastItemName || !PRONOUN_RX.test(query)) {
    return { resolvedQuery: query, usedContext: false };
  }
  const resolvedQuery = query.replace(PRONOUN_RX, memory.lastItemName);
  return {
    resolvedQuery,
    referencedItemId: memory.lastItemId,
    referencedItemName: memory.lastItemName,
    usedContext: true,
  };
}

export function compactMemory(memory: ConversationMemory, keepLast = 4): ConversationMemory {
  return {
    ...memory,
    turns: memory.turns.slice(-Math.max(1, keepLast)),
  };
}
