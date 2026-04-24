const mongoose=require("mongoose")

const studentAnswerModelSchema=new mongoose.Schema({
    answerSheetId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"AnswerSheet",
        required:true,
    },
    questionId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Question",
        required:true
    },
    answer:{
        type:String,
        required:true
    },
    questionNo:{
        type:Number,
        required:true
    }
},{timestamps:true})

module.exports=mongoose.model("StudentAnswer",studentAnswerModelSchema)