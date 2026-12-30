/**
 * Central frontend runtime configuration.
 * Reads values from the root .env file (configured via envDir in vite.config.js).
 * Never store API keys or secrets in frontend environment variables.
 */
export const APP_CONFIG = {
  name: 'ChronoGraph',
  subtitle: 'Temporal GraphRAG for Enterprise Forensics',
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api',
  backendStatus: 'pending', // Scheduled for Day 6 (FastAPI initialization)
  aiMode: 'demo', // Clearly flagged Demo Mode until LLM provider is configured
  dataClassification: 'synthetic',
  currentDay: 10,
  totalDays: 20,
};
