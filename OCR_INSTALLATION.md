# OCR Feature Installation Guide

## Required Packages

To enable OCR functionality in the Materia Medica module, you need to install the following packages:

```bash
npm install tesseract.js pdf-lib canvas
```

### Package Details:
- **tesseract.js** (~6 MB): OCR engine for text extraction from images
- **pdf-lib** (~2 MB): PDF manipulation and rendering
- **canvas** (~8 MB): Required for rendering PDF pages to images for OCR

### Total Size Impact:
- npm packages: ~16 MB in node_modules
- Language data (downloaded on first use): ~10 MB for English
- Your code: ~15 KB (minimal)

## Installation Steps:

1. Open your terminal in the project root directory
2. Run the installation command:
   ```bash
   npm install tesseract.js pdf-lib canvas
   ```
3. Wait for the installation to complete
4. Restart your development server if it's running
5. The OCR feature will now be available in the Materia Medica module

## Usage:

1. Go to the Materia Medica module
2. Hover over any uploaded book card
3. Click the 🔍 (magnifying glass) button that appears
4. Confirm the OCR conversion
5. Watch the progress bar as the PDF is processed
6. Once complete, the book will be fully searchable with extracted text

## Features:

- **Non-blocking UI**: OCR processing runs in the background
- **Real-time progress**: See current page and progress percentage
- **Automatic indexing**: Extracted text is automatically indexed for search
- **Offline processing**: All processing happens on your server (no internet required)
- **Privacy-friendly**: No data is sent to external services

## Notes:

- OCR processing time: ~30 seconds to 2 minutes depending on PDF size and page count
- The feature works completely offline (no internet required after package installation)
- All processing happens on your server (privacy-friendly)
- Progress is shown in real-time on the book card
- You can navigate away during processing - it continues in the background

## Troubleshooting:

If you encounter errors:
1. Make sure all packages are installed: `npm list tesseract.js pdf-lib canvas`
2. Try clearing node_modules and reinstalling: `rm -rf node_modules && npm install`
3. Restart your development server
4. Check the console for detailed error messages

