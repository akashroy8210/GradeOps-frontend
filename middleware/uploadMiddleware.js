const multer = require("multer")
const path = require("path")
const pdfPath = path.join(__dirname, "..", "Assets")
const storage = multer.diskStorage({

    destination: function (req, file, cb) {
        cb(null, pdfPath)
    },
    filename: function (req, file, cb) {
        cb(null, file.originalname)
    }
})

const upload = multer({ storage: storage })

module.exports = upload
