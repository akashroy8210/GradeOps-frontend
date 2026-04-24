const cloudinary = require("cloudinary").v2
const fs = require("fs")
const dotenv = require("dotenv").config()
cloudinary.config({
    cloud_name: process.env.CLOUD_NAME,
    api_key: process.env.CLOUD_API_KEY,
    api_secret: process.env.CLOUD_API_SECRET
})

const uploadCloudinary = async (localFilePath) => {
    if (!localFilePath) {
        return null
    }
    try {

        const response = await cloudinary.uploader.upload(localFilePath, {
            resource_type: "auto",
        })
        console.log(response)
        fs.unlinkSync(localFilePath)
        return response
    } catch (err) {
        fs.unlinkSync(localFilePath)
        throw err
    }
}
module.exports = uploadCloudinary