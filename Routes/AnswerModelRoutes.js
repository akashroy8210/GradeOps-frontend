const express=require("express")
const upload=require("../middleware/uploadMiddleware")
const { uploadAnswerModel } = require("../controllers/AnswerModelController")

const router=express.Router()

router.post('/answerModel',upload.single("answerModel"),uploadAnswerModel)

module.exports=router
