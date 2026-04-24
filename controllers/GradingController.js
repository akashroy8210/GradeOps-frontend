const ModelAnswer = require("../models/ModelAnswer");
const QuestionPaper = require("../models/QuestionPaper")
const StudentAnswer = require("../models/StudentAnswerModel")
const Question = require("../models/QuestionModel")
const geminiModel = require("../utils/Gemini");
const AnswerSheet = require("../models/AnswerSheet");
const Grading = require("../models/GradingModel")

exports.gradingAnswerSheet = async (req, res) => {
    try {
        //taking input questionpaper id and rubric to gradee the answer of the student
        const { questionPaperId, rubricText } = req.body;


        //finding the question paper
        const questionPaper = await QuestionPaper.findById(questionPaperId)
        if (!questionPaper) {
            return res.status(400).json({ error: "question paper not found" })
        }


        //finding the answer sheet of the students of the question paper
        const answerSheets = await AnswerSheet.find({ questionPaperId })
        if (!answerSheets.length) {
            return res.status(400).json({ error: "answer sheets not found" })
        }
        const responseGrading = []
        for (let answerSheet of answerSheets) {

            try{
                //finding student answer through answer sheet 
            const answerSheetId = answerSheet._id
            const studentAnswers = await StudentAnswer.find({ answerSheetId })


            //storing the questions answer modelanswer 
            const gradingPayload = []


            //loop all the answer of student answer
            for (let studentAnswer of studentAnswers) {

                //storing the student answer
                const answer = studentAnswer.answer? studentAnswer.answer : ""


                //storing the question no
                const questionNo = studentAnswer.questionNo


                //storing the question id
                const questionId = studentAnswer.questionId


                //finding the question from the question id
                const question = await Question.findById(questionId)
                if (!question) {
                    return res.status(400).json({ error: "question not found" })
                }


                //finding the model answer from the question id
                const modelAnswer = await ModelAnswer.findOne({ questionId })
                if (!modelAnswer) {
                    return res.status(400).json({ error: "model answer not found" })
                }

                gradingPayload.push({
                    studentAnswerId: studentAnswer._id,
                    answerSheetId: answerSheetId,
                    questionId: question._id,
                    questionNo: question.questionNo,
                    question: question.question,
                    modelAnswer: modelAnswer.answer,
                    maxMarks: question.maxMarks,
                    section: question.section,
                    studentAnswer: answer
                })
            }

            if (!gradingPayload.length) {
                continue
            }

            const prompt = `
                CRITICAL OUTPUT INSTRUCTION:
Return ONLY a valid JSON array.
Do NOT wrap the response in markdown.
Do NOT return code fences.
Do NOT include explanations, notes, or extra text.
The response must start with [ and end with ].
It must be directly parsable by JSON.parse().

You are an expert exam evaluator.

You will receive an array of question-wise answer objects for ONE student's answer sheet.

Your task is to grade each student answer against:
- the question
- the model answer
- the maximum marks
- the rubric

GRADING RULES:
1. Evaluate each item independently.
2. Award marks between 0 and maxMarks only.
3. Never exceed maxMarks.
4. Give 0 if the answer is blank, irrelevant, or completely wrong.
5. Reward conceptual correctness even if wording differs from the model answer.
6. Penalize missing key points, incorrect concepts, incomplete answers, and irrelevant content.
7. Ignore grammar/spelling mistakes if the meaning is clear.
8. Feedback must be short, specific, and useful.
9. Do not hallucinate missing content.
10. Return exactly one result object for each input object.
11. ai marks cannot be greater than full marks.

Rubric:
${rubricText || "Grade strictly based on correctness, completeness, relevance, and clarity."}

Input:
${JSON.stringify(gradingPayload, null, 2)}

Return valid JSON only in this exact format:
[
  {
    "studentAnswerId": "string",
    "answerSheetId": "string",
    "questionId": "string",
    "questionNo": 1,
    "aiMarks": 0,
    "fullMarks": 0,
    "feedback": "string",
    "status": "approved"
  }
]

                `
            const response = await geminiModel(prompt)
            const cleaned = response
                .replace(/```json\s*/i, "")
                .replace(/```/g, "")
                .trim()

            const responseJson = JSON.parse(cleaned)
            responseGrading.push({
                answerSheetId,
                grading: responseJson
            })
            for (const grading of responseJson){
                await Grading.create({
                    studentAnswerId: grading.studentAnswerId,
                    aiMarks: grading.aiMarks,
                    fullMarks: grading.fullMarks,
                    feedback: grading.feedback,
                    status: grading.status
                })
                console.log("graded", grading.studentAnswerId)
            }
            }catch(error){
                continue;
            }

        }

        res.status(200).json({
            success: true,
            responseGrading
        })

    } catch (err) {
        res.status(400).json({ error: err.message })
    }
}
