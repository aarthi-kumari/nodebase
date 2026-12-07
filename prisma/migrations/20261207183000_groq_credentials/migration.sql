-- Groq is the default AI credential type. Existing provider values stay valid.
ALTER TYPE "CredentialType" ADD VALUE 'GROQ' BEFORE 'OPENAI';
