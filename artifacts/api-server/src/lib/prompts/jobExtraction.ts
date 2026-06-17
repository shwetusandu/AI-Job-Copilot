export function buildJobExtractionPrompt(jdText: string): string {
  return `You are an expert job description analyst. Extract structured requirements from the following job description.

Return ONLY a valid JSON object with this exact structure (no markdown, no code blocks):
{
  "requiredSkills": ["skill1", "skill2", ...],
  "preferredSkills": ["skill1", "skill2", ...],
  "experienceRequired": "e.g. 3-5 years of experience in...",
  "responsibilities": ["responsibility 1", "responsibility 2", ...],
  "qualifications": ["qualification 1", "qualification 2", ...],
  "summary": "One paragraph summary of what this role involves and who they are looking for"
}

Job description:
${jdText}`;
}
