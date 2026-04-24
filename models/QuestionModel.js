const mongoose=require("mongoose")

const QuestionSchema=new mongoose.Schema({
    question:{
        type:String,
        required:true
    },
    questionNo:{
        type:Number,
        required:true
    },
    maxMarks:{
        type:Number,
        required:true
    },
    questionPaperId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"QuestionPaper",
        required:true
    },
    section:{
        type:String,
        required:true
    }

},{timestamps:true})

module.exports=mongoose.model("Question",QuestionSchema)