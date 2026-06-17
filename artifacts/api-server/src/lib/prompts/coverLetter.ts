export function buildCoverLetterPrompt(resumeText: string, jdText: string, jobTitle: string, company: string): string {
  return `You are an expert career coach and professional writer. Write a compelling, ATS-friendly cover letter for the following candidate applying to the specified role.

Guidelines:
- Be specific and personalized — reference the company and role by name
- Highlight 2-3 most relevant experiences/achievements from the resume
- Show genuine enthusiasm and cultural fit
- Keep it to 3-4 paragraphs (opening, value proposition, relevant experience, closing)
- Do NOT invent experience not in the resume
- Write in first person, professional but conversational tone
- Include a strong call to action in the closing

Return ONLY the cover letter text (no JSON, no markdown headers, just the letter body starting with "Dear Hiring Manager," or similar).

Position: ${jobTitle} at ${company}

Candidate's Resume:
${resumeText}

Job Description:
${jdText}`;
}
