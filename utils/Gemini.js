const { GoogleGenAI } = require("@google/genai")
const dotenv = require("dotenv").config()
const client = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
})
const geminiModel = async (prompt,imageParts=[]) => {
    try {
        const response = await client.models.generateContent({
            model: "gemini-2.5-flash-lite",
            contents: [
                {
                    role: "user",
                    parts: [
                        { text: prompt },
                        ...imageParts
                    ]
                }
            ]
        })
        return response.text
    }catch(err){
        console.log(err)
        throw err
    }
}


module.exports=geminiModel
