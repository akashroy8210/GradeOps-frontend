const pdfToImage = require("../utils/pdfToImage")
const imageToText = require("../utils/imageToText")
const geminiModel = require("../utils/Gemini")
const uploadCloudinary = require("../utils/Cloudinary")
const ModelAnswer = require("../models/ModelAnswer")
const Question = require("../models/QuestionModel")
const QuestionPaper = require("../models/QuestionPaper")

const prompt = `
    You are a highly accurate OCR system for handwritten notebook content.

Task:
Extract all text exactly as written.

Strict Rules:
- Do NOT summarize, interpret, or correct anything.
- Preserve original formatting (line breaks, paragraphs, lists).
- Maintain spelling errors as is.
- If any word is unclear, replace it with [unclear].
- Do NOT hallucinate missing words.
- Keep mathematical expressions and symbols exactly as written.

Output:
Return only the extracted text. No explanation.
`


exports.uploadAnswerModel = async (req, res) => {
    try {
        //request pdf from user
        const answerModelPdf = req.file
        if (!answerModelPdf) {
            return res.status(400).json({ error: "Please upload a pdf file" })
        }


        // converting pdf to image
        const imagePaths = await pdfToImage(answerModelPdf.path)
        if (imagePaths.length === 0) {
            return res.status(400).json({ error: "PDF to image conversion failed" })
        }


        //uploading pdf to cloudinary
        const response = await uploadCloudinary(answerModelPdf.path)
        if (response.error) {
            return res.status(400).json({ error: response.error.message })
        }


        //converting image to text to pass ai model
        const imageParts = await imageToText(imagePaths)
        if (imageParts.length === 0) {
            return res.status(400).json({ error: "Image to text conversion failed" })
        }


        // calling ai model and returning the extracted text 
        const answerModelText = await geminiModel(prompt, imageParts)
        if (answerModelText.error) {
            return res.status(400).json({ error: answerModelText.error.message })
        }


        const parsePrompt = `
CRITICAL OUTPUT INSTRUCTION:

- Return ONLY a valid JSON object
- Do NOT add explanation
- Output must start with { and end with }
- Must be directly usable in JSON.parse()
Do NOT wrap the response in markdown.
Do NOT return markdown code fences.
Do NOT wrap the JSON in code blocks.
Do NOT include explanation, headings, notes, or extra text.

--------------------------------------------------

You are a strict text parser.

Your job is to extract structured data from model answer text.

DO NOT summarize, rewrite, or modify any content.
COPY answers exactly as given.

--------------------------------------------------

OUTPUT FORMAT:

{
  "subjectCode": "",
  "answers": [
    {
      "questionNo": number,
      "answer": ""
    }
  ]
}

--------------------------------------------------

PARSING RULES:

1. SUBJECT CODE:
- Extract subject code like CS201
- It may appear as:
  "Subject Code: CS201"
- Return only the code (uppercase)

2. QUESTION DETECTION:
- Questions are labeled like:
  Q1, Q2, Q3 ... Q10
- Extract the number only (1-10)

3. ANSWER EXTRACTION:
- Each Q has one answer block
- Answer may span multiple lines
- You MUST capture FULL answer
- Continue until next Q starts

4. IMPORTANT:
- Do NOT include question text
- Do NOT remove any content from answers
- Join multi-line answers into one string
- Do NOT shorten answers

5. IGNORE:
- Titles, headings, extra text
- Only extract subjectCode + answers

6. STRICT:
- If something is missing → return empty string
- DO NOT hallucinate
- DO NOT guess

--------------------------------------------------

EXAMPLE:

Input:
Subject Code: CS201

Q1
Time complexity is...

Q2
Stack is...

Output:
{
  "subjectCode": "CS201",
  "answers": [
    { "questionNo": 1, "answer": "Time complexity is..." },
    { "questionNo": 2, "answer": "Stack is..." }
  ]
}

--------------------------------------------------

INPUT TEXT:
${answerModelText}

--------------------------------------------------

OUTPUT:
`;
        // parsing the extracted text into questions no and answer
        const parsed=await geminiModel(parsePrompt)
        const cleaned = parsed
            .replace(/```json\s*/i, "")
            .replace(/```/g, "")
            .trim()
        const parsedAnswerModel = JSON.parse(cleaned)
        let questionPaper = null

        
        //finding question paper based on subject code
        if (parsedAnswerModel.subjectCode) {
            questionPaper = await QuestionPaper.findOne({ subjectCode: parsedAnswerModel.subjectCode })
            if (!questionPaper) {
                return res.status(400).json({ error: "Question paper not found for subject code" })
            }
        }

        const savedAnswers = []

        for (const answer of parsedAnswerModel.answers) {
            const question = await Question.findOne({
                questionNo: answer.questionNo,
                questionPaperId: questionPaper ? questionPaper._id : null
            })
            if (!question) {
                return res.status(400).json({ error: `Question ${answer.questionNo} not found` })
            }

            const savedAnswer = await ModelAnswer.create({
                questionId: question._id,
                answer: answer.answer,
                questionNo: answer.questionNo
            })
            savedAnswers.push(savedAnswer)
        }

        return res.status(200).json({
            message: "Answer model uploaded successfully",
            parsedAnswerModel,
            savedAnswersCount: savedAnswers.length
        })
    } catch (err) {
        console.log(err)
        return res.status(500).json({ error: err.message })
    }
}
