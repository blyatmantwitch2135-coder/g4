import { GoogleGenAI, Type, Schema } from "@google/genai";
import { Criterion, GradingResult } from "../types";
import { fileToBase64, getMimeType } from "../utils";

// Initialize AI
// The API key must be obtained exclusively from process.env.API_KEY
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const MODEL_NAME = "gemini-3-flash-preview";

export const parseRubricFromImage = async (file: File): Promise<Criterion[]> => {
  const base64Data = await fileToBase64(file);
  const mimeType = getMimeType(file);

  const prompt = `
    You are an expert educational assessment specialist. 
    Analyze the attached rubric document (Image or PDF).
    Extract the assessment criteria.
    For each criterion, identify:
    1. The Name (e.g., "Criterion A: Knowing and Understanding")
    2. The Maximum Score available (e.g., 8)
    3. A brief summary of the highest level descriptor.

    Return a JSON array of criteria.
  `;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Data,
              mimeType: mimeType
            }
          },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            criteria: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  maxScore: { type: Type.NUMBER },
                  description: { type: Type.STRING },
                },
                required: ["name", "maxScore", "description"]
              }
            }
          }
        }
      }
    });

    const json = JSON.parse(response.text || "{}");
    if (json.criteria) {
      return json.criteria.map((c: any, index: number) => ({
        id: `crit-${index}`,
        name: c.name,
        maxScore: c.maxScore,
        description: c.description
      }));
    }
    return [];

  } catch (error) {
    console.error("Error parsing rubric:", error);
    throw new Error("Failed to parse rubric using AI.");
  }
};

export const gradeStudentSubmission = async (
  studentFile: File,
  rubricCriteria: Criterion[],
  assignmentDetails: { title: string; description: string },
  rubricFile: File | null
): Promise<GradingResult> => {
  const studentBase64 = await fileToBase64(studentFile);
  const studentMime = getMimeType(studentFile);

  const criteriaContext = JSON.stringify(rubricCriteria);
  
  // Construct parts. If rubric file is available, we pass it again for visual context, 
  // though the parsed criteria is usually enough. Passing the original visual rubric 
  // helps the AI matching specific visual layout descriptors if needed.
  const parts: any[] = [
    {
      text: `
      You are an expert IB MYP Examiner.
      
      Assignment: ${assignmentDetails.title}
      Task: ${assignmentDetails.description}
      
      Grading Context:
      Below is the student's submission. 
      You must grade this work against the following criteria:
      ${criteriaContext}
      
      Instructions:
      1. Analyze the student work deeply.
      2. For EACH criterion, assign a score based strictly on the rubric.
      3. Provide explicit evidence from the text to support the score.
      4. Explain what prevented a higher score.
      5. Provide constructive feedback (strengths, improvements, one actionable step).
      6. Be objective, calm, and professional.
      
      Format your response as a strictly structured JSON object matching the schema.
      `
    },
    {
      inlineData: {
        data: studentBase64,
        mimeType: studentMime
      }
    }
  ];

  // Optional: Attach rubric original file for context if it exists (improves accuracy)
  if (rubricFile) {
     const rubricBase64 = await fileToBase64(rubricFile);
     const rubricMime = getMimeType(rubricFile);
     parts.push({
        inlineData: {
            data: rubricBase64,
            mimeType: rubricMime
        }
     });
     parts[0].text += "\n(The original rubric document is also attached for reference).";
  }

  const responseSchema: Schema = {
    type: Type.OBJECT,
    properties: {
      studentName: { type: Type.STRING, description: "Extract name if present, else use 'Student'" },
      criterionResults: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            criterionName: { type: Type.STRING },
            score: { type: Type.NUMBER },
            maxScore: { type: Type.NUMBER },
            reasoning: { type: Type.STRING },
            improvementTip: { type: Type.STRING }
          },
          required: ["criterionName", "score", "maxScore", "reasoning", "improvementTip"]
        }
      },
      feedback: {
        type: Type.OBJECT,
        properties: {
          strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
          improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
          actionableStep: { type: Type.STRING }
        },
        required: ["strengths", "improvements", "actionableStep"]
      }
    },
    required: ["studentName", "criterionResults", "feedback"]
  };

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: { parts },
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
        thinkingConfig: { thinkingBudget: 1024 } // Enable deeper reasoning for grading
      }
    });

    const result = JSON.parse(response.text || "{}");
    
    // Calculate total
    const totalScore = result.criterionResults.reduce((acc: number, curr: any) => acc + curr.score, 0);
    const maxTotalScore = result.criterionResults.reduce((acc: number, curr: any) => acc + curr.maxScore, 0);

    return {
        studentName: result.studentName === "Student" ? studentFile.name.split('.')[0] : result.studentName,
        fileName: studentFile.name,
        totalScore,
        maxTotalScore,
        criterionResults: result.criterionResults,
        feedback: result.feedback
    };

  } catch (error) {
    console.error("Error grading submission:", error);
    throw new Error("AI grading failed.");
  }
};