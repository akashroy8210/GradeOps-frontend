
const parseQuestionPaper = async (text) => {
    const lines = text.split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0)
    const result = {
        subjectName: "",
        subjectCode: "",
        totalMarks: 0,
        questions: []
    }
    let currentSection = ""
    let currentSectionMarks = 0;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i]

        if (!result.subjectName && /^subject\s*:?\s*/i.test(line)) {
            result.subjectName = line.replace(/^subject\s*:?\s*/i, "").trim()
            continue;
        }

        if (!result.subjectCode && /(?:subject|course)\s*code/i.test(line)) {
            const codeMatch = line.match(/[A-Z]{2,}(?:-[A-Z0-9]+)?\d+/i);
            if (codeMatch) {
                result.subjectCode = codeMatch[0].trim();
            }
            continue;
        }
        if (!result.totalMarks && /(maximum|max|total)\s*marks/i.test(line)) {
            const marksMatch = line.match(/\d+/);
            if (marksMatch) {
                result.totalMarks = Number(marksMatch[0]);
            }
            continue;
        }

        const sectionMatch = line.match(/^section\s+([a-z])/i);
        if (sectionMatch) {
            currentSection = sectionMatch[1].toUpperCase();
            const sectionMarksMatch = line.match(/\d+/);
            currentSectionMarks = sectionMarksMatch ? Number(sectionMarksMatch[0]) : 0;
            continue;
        }
        const questionMatch = line.match(/^(?:Q\.?\s*)?(\d+)[\.\)\-]?\s+(.*)/i);

        if (questionMatch) {
            result.questions.push({
                questionNo: Number(questionMatch[1]),
                question: questionMatch[2].trim(),
                maxMarks: currentSectionMarks,
                section: currentSection,
            });
        }

    }
    if (!result.subjectName && result.subjectCode) {
        const codeIndex = lines.findIndex((line) => line.includes(result.subjectCode));

        if (codeIndex > 0) {
            result.subjectName = lines[codeIndex - 1];
        }
    }
    return result
}

module.exports = parseQuestionPaper