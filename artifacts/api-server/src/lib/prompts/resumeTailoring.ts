export function buildResumeTailoringPrompt(resumeText: string, jdText: string): string {
  return `You are an expert resume writer and career coach. Tailor the candidate's resume for the specific job description.

IMPORTANT CONSTRAINTS:
- Do NOT invent new experience, companies, degrees, or certifications the candidate doesn't have
- Only enhance, reframe, and optimize what is already present in their resume
- Use keywords and phrasing from the job description where truthfully applicable
- Make experience bullet points more impactful and ATS-optimized

Return ONLY a valid JSON object with this exact structure (no markdown, no code blocks):
{
  "professionalSummary": "Tailored 2-3 sentence professional summary optimized for this role",
  "skillsSection": ["skill1", "skill2", "skill3"],
  "experienceEnhancements": [
    {
      "originalRole": "Original job title at company",
      "enhancedBullets": [
        "Optimized bullet point 1",
        "Optimized bullet point 2"
      ]
    }
  ],
  "additionalTips": ["Tip 1 for this specific application", "Tip 2"]
}

Original Resume:
${resumeText}

Target Job Description:
${jdText}`;
}
