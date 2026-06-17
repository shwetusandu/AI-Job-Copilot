export function buildResumeParsingPrompt(rawText: string): string {
  return `You are an expert resume parser. Extract structured information from the following resume text.

Return ONLY a valid JSON object with this exact structure (no markdown, no code blocks):
{
  "skills": ["skill1", "skill2", ...],
  "experience": [
    {
      "company": "Company Name",
      "role": "Job Title",
      "duration": "Jan 2020 - Dec 2022",
      "highlights": ["achievement 1", "achievement 2"]
    }
  ],
  "education": [
    {
      "institution": "University Name",
      "degree": "Bachelor of Science in Computer Science",
      "year": "2019"
    }
  ],
  "certifications": ["Certification 1", "Certification 2"],
  "summary": "Brief professional summary extracted or inferred from the resume"
}

Resume text:
${rawText}`;
}
