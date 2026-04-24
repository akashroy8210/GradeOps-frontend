const express=require("express")
const { gradingAnswerSheet } = require("../controllers/GradingController")
const router=express.Router()

router.post('/grading',gradingAnswerSheet)

module.exports=router