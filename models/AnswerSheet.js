const mongoose = require("mongoose");
const QuestionPaper = require("./QuestionPaper");

const AnswerSheetSchema=new mongoose.Schema({
    studentName:{
        type:String,
        required:true
    },
    studentRoll:{
        type:Number,
        required:true
    },
    subjectCode:{
        type:String,
        required:true
    },
    questionPaperId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"QuestionPaper",
        required:true
    }
})

module.exports=mongoose.model("AnswerSheet",AnswerSheetSchema)