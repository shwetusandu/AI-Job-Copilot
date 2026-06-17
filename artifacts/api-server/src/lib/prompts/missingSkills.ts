export function buildMissingSkillsPrompt(resumeText: string, jdText: string): string {
  return `You are an expert career coach. Identify skills and qualifications that appear in the job description but are missing or underrepresented in the candidate's resume.

Return ONLY a valid JSON object with this exact structure (no markdown, no code blocks):
{
  "missingSkills": [
    {
      "skill": "Skill Name",
      "importance": "<one of: critical, important, nice-to-have>",
      "suggestion": "Concrete action to acquire or demonstrate this skill"
    }
  ],
  "missingKeywords": ["keyword1", "keyword2"],
  "improvements": [
    "Specific suggestion to improve the resume for this role"
  ]
}

Resume:
${resumeText}

Job Description:
${jdText}`;
}
