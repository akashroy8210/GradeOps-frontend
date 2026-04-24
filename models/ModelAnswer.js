const mongoose=require("mongoose")

const ModelAnswerSchema=new mongoose.Schema({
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
})

module.exports=mongoose.model("ModelAnswer",ModelAnswerSchema)