const express=require("express");
const dotenv=require("dotenv");
const connectionDB=require("./service/db")
const questionPaperRoutes=require("./Routes/Question.Paper.Routes")
const answerSheetRoutes=require("./Routes/AnswerSheet.Routes")
const answerModelRoutes=require("./Routes/AnswerModelRoutes")
const gradingRoutes=require("./Routes/GradingRoutes")
dotenv.config()


const app=express();

app.use(express.json());
const PORT=process.env.PORT ||8000;
connectionDB()
app.get('/', (req, res) => {
    res.send('Hello from Backend!')
})
app.use('/instructor',questionPaperRoutes)
app.use('/instructor',answerSheetRoutes)
app.use('/instructor',answerModelRoutes)
app.use('/instructor',gradingRoutes)

app.listen(PORT,()=>{
    console.log(`server is running on http://localhost:${PORT}`);
})
