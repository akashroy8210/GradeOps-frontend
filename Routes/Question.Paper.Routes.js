const express=require("express")
const { uploadQusestionPaper } = require("../controllers/QusetionPaperControllers")
const upload=require("../middleware/uploadMiddleware")
const router=express.Router()

router.post('/questionPaper',upload.single("questionPaper"),uploadQusestionPaper)

module.exports=router
