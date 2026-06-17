export function buildInterviewPrepPrompt(resumeText: string, jdText: string, jobTitle: string, company: string): string {
  return `You are an expert interview coach. Generate a comprehensive interview preparation guide for a candidate applying for the specified role.

Return ONLY a valid JSON object with this exact structure (no markdown, no code blocks):
{
  "behavioralQuestions": [
    {
      "question": "Tell me about a time when...",
      "starAnswer": {
        "situation": "Describe the context...",
        "task": "What was your responsibility...",
        "action": "What specific steps did you take...",
        "result": "What was the outcome..."
      },
      "tip": "Key point to emphasize for this role"
    }
  ],
  "technicalQuestions": [
    {
      "question": "Technical question specific to the role",
      "keyPoints": ["Key point to cover 1", "Key point to cover 2"],
      "sampleAnswer": "Brief guidance on how to answer"
    }
  ],
  "questionsToAsk": [
    "Thoughtful question to ask the interviewer 1",
    "Thoughtful question to ask the interviewer 2",
    "Thoughtful question to ask the interviewer 3"
  ],
  "companyResearchTips": [
    "Research tip specific to ${company} 1",
    "Research tip 2"
  ],
  "overallTips": [
    "General tip for this specific role and company"
  ]
}

Generate 3 behavioral questions, 3 technical questions, and 3 questions to ask.

Position: ${jobTitle} at ${company}

Candidate's Resume:
${resumeText}

Job Description:
${jdText}`;
}
