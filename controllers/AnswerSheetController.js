const pdfToImage = require("../utils/pdfToImage")
const imageToText = require("../utils/imageToText")
const geminiModel = require("../utils/Gemini")
const uploadCloudinary = require("../utils/Cloudinary")
const AnswerSheet = require("../models/AnswerSheet")
const StudentAnswer = require("../models/StudentAnswerModel")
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

exports.uploadAnswerSheet = async (req, res) => {
    try {
        // take the pdf file from the request
        const answerSheetPdf = req.file
        if (!answerSheetPdf) {
            return res.status(400).json({ error: "Please upload a pdf file" })
        }

        //pdf to images
        const imagePaths = await pdfToImage(answerSheetPdf.path)
        if (imagePaths.length == 0) {
            return res.status(400).json({ error: "PDF to image conversion failed" })
        }
        console.log("pdf converted to images")

        //upload to cloudinary
        const response = await uploadCloudinary(answerSheetPdf.path)
        if (response.error) {
            return res.status(400).json({ error: response.error.message })
        }
        console.log("pdf uploaded to cloudinary", response.secure_url)

        //convert image to text
        const imageParts = await imageToText(imagePaths)
        if (imageParts.length == 0) {
            return res.status(400).json({ error: "Image to text conversion failed" })
        }
        console.log('image to text done ')

        //send the text to the gemini api
        const answerSheetText = await geminiModel(prompt, imageParts)
        if (answerSheetText.error) {
            return res.status(400).json({ error: answerSheetText.error.message })
        }
        // console.log(answerSheetText)
        console.log(answerSheetText)

        const promptParse = `
CRITICAL OUTPUT INSTRUCTION:
Return ONLY one valid JSON object.
Do NOT wrap the response in markdown.
Do NOT return markdown code fences.
Do NOT wrap the JSON in code blocks.
Do NOT include explanation, headings, notes, or extra text.
The response must start with { and end with }.
It must be directly parsable by JSON.parse().

You are a strict parser for OCR text extracted from handwritten student answer sheets.

Your job is to reorganize the OCR text into structured JSON only.
You must not rewrite, summarize, improve, or invent content.

OUTPUT FORMAT (STRICT JSON ONLY):
{
  "studentName": "",
  "studentRoll": 0,
  "subjectCode": "",
  "answers": [
    {
      "questionNo": 0,
      "answer": ""
    }
  ]
}

PARSING RULES:

1. STUDENT INFO
- Extract student name from lines containing "Name" or "Student Name".
- Extract only the actual name, not extra labels.
- Extract numeric roll number only.
- Extract subject code like CS201, CS-201, IT301, etc.
- If not found, return empty string or 0.

2. DO NOT MODIFY TEXT
- Copy answer text exactly as present in OCR.
- Preserve original spelling mistakes.
- Do not paraphrase.
- Do not generate missing words.
- If OCR text is unclear, keep it as provided.

3. QUESTION DETECTION
A new question should be created only when there is strong evidence of a real question heading, such as:
- Q1, Q2, Q3
- Q.1, Q.2
- Question 1, Question 2
- clearly separated numbered headings that obviously begin a new answer

4. VERY IMPORTANT: DO NOT SPLIT POINT-WISE ANSWERS
Students may write point-wise answers inside one answer using:
- 1.
- 2.
- 3.
- a)
- b)
- i)
- ii)

These are often only bullet points inside the SAME answer.
Do NOT treat them as new questions unless it is very clear that a new question has started.

5. AMBIGUOUS NUMBERING
- OCR may incorrectly detect numbering.
- If a numbered line is unclear, treat it as part of the current answer.
- When unsure, prefer keeping text inside the current answer instead of creating a new question.
- Do NOT invent extra questions.

6. ANSWER GROUPING
- Once a question starts, collect all following lines into that answer
- Continue until the next clear question heading appears
- Multi-line answers must be merged into one string separated by spaces
- Do not drop any lines belonging to the answer

7. REMOVE ONLY LABELS
- Remove labels like "Ans", "Ans:", "Answer:"
- Remove the question label itself if needed
- Keep the actual answer text exactly as written

8. IGNORE NON-ANSWER TEXT
Ignore headings or metadata like:
- Section A / Section B
- Time
- Instructions
- Maximum marks
- Page decorations
But do not remove actual answer content.

9. NO HALLUCINATION
- Do not create student name, roll number, subject code, or question numbers if they are not clearly present
- Do not create extra answers
- Do not guess missing question numbers

10. SAFETY RULE
If the text is messy or uncertain, return fewer questions rather than inventing extra ones.

INPUT OCR TEXT:
${answerSheetText}

`;
        console.log("parse prompt created")
        const parsed = await geminiModel(promptParse)
        console.log("answer sheet parsed")
        const cleaned = parsed
            .replace(/```json\s*/i, "")
            .replace(/```/g, "")
            .trim()
        const parsedAnswerSheet = JSON.parse(cleaned)
        console.log(parsedAnswerSheet)


        //finding the question paper
        const questionPaper = await QuestionPaper.findOne({ subjectCode: parsedAnswerSheet.subjectCode })
        if (!questionPaper) {
            return res.status(400).json({ error: "Question paper not found" })
        }

        //save the answer sheet
        const answerSheet = await AnswerSheet.create({
            studentName: parsedAnswerSheet.studentName,
            studentRoll: parsedAnswerSheet.studentRoll,
            subjectCode: parsedAnswerSheet.subjectCode,
            questionPaperId: questionPaper._id
        })
        if (!answerSheet) {
            return res.status(400).json({ error: "Answer sheet not saved" })
        }
        console.log('answer sheet saved')
        //save the answers
        for (let i = 0; i < parsedAnswerSheet.answers.length; i++) {
            const answer = parsedAnswerSheet.answers[i]
            const question = await Question.findOne({ questionNo: parsedAnswerSheet.answers[i].questionNo, questionPaperId: questionPaper._id })
            if (!question) {
                return res.status(400).json({ error: "Question not found" })
            }
            await StudentAnswer.create({
                answerSheetId: answerSheet._id,
                questionId: question._id,
                answer: answer.answer,
                questionNo: answer.questionNo
            })
            console.log(StudentAnswer)
        }

        res.status(200).json({ message: "Answer sheet uploaded" })

    } catch (err) {
        res.status(500).json({ error: err.message })
    }
}
