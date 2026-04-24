const pdfPoppler = require("pdf-poppler")
const path = require("path")
const fs = require("fs")
const pdfToImage = async (localFilePath) => {
    const outputDir = path.join(__dirname, "..", "Assets")
    const outputPrefix = path.basename(localFilePath, path.extname(localFilePath))
    let options = {
        format: 'png',
        out_dir: outputDir,
        out_prefix: outputPrefix,
        page: null
    }
    try {
        // Convert all pages in one call so real failures are not mistaken for "no more pages".
        await pdfPoppler.convert(localFilePath, options)
        const imagePaths = fs.readdirSync(outputDir)
            .filter((file) => file.startsWith(outputPrefix) && file.endsWith(".png"))
            .map((file) => path.join(outputDir, file))
        console.log("pdf converted to images")
        return imagePaths
    } catch (err) {
        // Bubble up the actual converter error to the route for easier debugging.
        throw new Error(`PDF to image conversion failed: ${err.message}`)
    }
}

module.exports = pdfToImage
