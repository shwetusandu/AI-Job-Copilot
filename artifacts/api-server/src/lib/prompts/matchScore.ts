export function buildMatchScorePrompt(resumeText: string, jdText: string): string {
  return `You are an expert recruiter and career coach. Analyze how well the candidate's resume matches the job description.

Return ONLY a valid JSON object with this exact structure (no markdown, no code blocks):
{
  "score": <integer 0-100>,
  "recommendation": "<one of: Apply, Consider, Skip>",
  "strengths": ["strength 1", "strength 2", "strength 3"],
  "gaps": ["gap 1", "gap 2", "gap 3"],
  "summary": "2-3 sentence summary explaining the match quality and key factors"
}

Scoring guide:
- 80-100: Strong match → "Apply"
- 50-79: Partial match → "Consider"  
- 0-49: Weak match → "Skip"

Resume:
${resumeText}

Job Description:
${jdText}`;
}
