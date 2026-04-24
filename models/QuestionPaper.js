const mongoose=require("mongoose")

const questionPaperSchema=new mongoose.Schema({
    subjectCode:{
        type:String,
        required:true
    },
    subjectName:{
        type:String,
        required:true
    },
    totalMarks:{
        type:Number,
        required:true
    }
},{timestamps:true})

module.exports=mongoose.model("QuestionPaper",questionPaperSchema)