const mongoose=require("mongoose")

const gradingModelSchema=new mongoose.Schema({
    studentAnswerId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"StudentAnswer",
        required:true,
        unique:true
    },
    aiMarks:{
        type:Number,
        required:true
    },
    fullMarks:{
        type:Number,
        required:true
    },
    feedback:{
        type:String,
        required:true
    },
    status:{
        type:String,
        enum:["edited","approved"],
        required:true
    },
    finalMarks:{
        type:Number
    },
    reviewedBy:{
        type:String
    },
    TAFeedback:{
        type:String
    }
},{timestamps:true})

module.exports=mongoose.model("Grading",gradingModelSchema)