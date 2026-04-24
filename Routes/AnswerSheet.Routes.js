const express=require("express")
const { uploadAnswerSheet } = require("../controllers/AnswerSheetController")
const upload=require("../middleware/uploadMiddleware")
const router=express.Router()

router.post('/studentAnswer',upload.single("studentAnswer"),uploadAnswerSheet)

module.exports=router