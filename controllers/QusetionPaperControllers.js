const uploadCloudinary = require("../utils/Cloudinary")
const pdfToImage = require("../utils/pdfToImage")
const imageToText = require("../utils/imageToText")
const geminiModel = require("../utils/Gemini")
const parseQuestionPaper = require("../parse/QuestionPaperParse")
const QuestionModel = require("../models/QuestionModel")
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

exports.uploadQusestionPaper = async (req, res) => {
    try {
        // take the pdf file from the request
        const questionPaperPdf = req.file
        if (!questionPaperPdf) {
            return res.status(400).json({ error: "Please upload a pdf file" })
        }
        // convert the pdf to images
        const imagePaths = await pdfToImage(questionPaperPdf.path)
        if (imagePaths.length == 0) {
            return res.status(400).json({ error: "PDF to image conversion failed" })
        }
        console.log("pdf converted to images", imagePaths)

        // upload the pdf to cloudinary
        const response = await uploadCloudinary(questionPaperPdf.path)
        if (response.error) {
            return res.status(400).json({ error: response.error.message })
        }
        console.log("pdf uploaded to cloudinary", response.secure_url)

        // convert the images to text
        const imageParts = await imageToText(imagePaths)
        if (imageParts.length == 0) {
            return res.status(400).json({ error: "Image to text conversion failed" })
        }
        console.log('image to text done ', imageParts)

        // send the text to the openai api
        const questionPaperText = await geminiModel(prompt,imageParts)
        if (questionPaperText.error) {
            return res.status(400).json({ error: questionPaperText.error.message })
        }
        console.log("question paper text", questionPaperText)

        //parse the question paper
        const parsedQuestionPaper = await parseQuestionPaper(questionPaperText)
        if (parsedQuestionPaper.error) {
            return res.status(400).json({ error: parsedQuestionPaper.error.message })
        }
        console.log("parsed question paper", parsedQuestionPaper)

        // create the question paper
        const questionPaper = await QuestionPaper.create({
            subjectCode: parsedQuestionPaper.subjectCode,
            subjectName: parsedQuestionPaper.subjectName,
            totalMarks: parsedQuestionPaper.totalMarks
        })
        console.log("question paper created", questionPaper)
        // create the questions
        await QuestionModel.insertMany(
            parsedQuestionPaper.questions.map((question) => ({
                question: question.question,
                questionNo: question.questionNo,
                maxMarks: question.maxMarks,
                questionPaperId: questionPaper._id,
                section: question.section
            }))
        )
        console.log("questions created")

        res.status(200).json({ message: "Question paper uploaded successfully", questionPaper, parsedQuestionPaper })

    } catch (err) {
        console.log(err)
        res.status(500).json({ error: err.message })
    }
}




