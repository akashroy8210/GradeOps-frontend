const fs = require("fs");
const imageToText = async (imagePaths) => {
  const imageParts = imagePaths.map((imagePath) => {
    const imageBuffer = fs.readFileSync(imagePath, { encoding: "base64" })
    return {
      inlineData: {
        mimeType: "image/png",
        data: imageBuffer
      }
    }
  })
  return imageParts

};

module.exports = imageToText;
